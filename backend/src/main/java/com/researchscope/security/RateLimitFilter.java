package com.researchscope.security;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private final int aiRequestsPerMinute;
    private final int ingestionRequestsPerMinute;

    private final Cache<String, WindowCounter> counters = Caffeine.newBuilder()
            .maximumSize(10_000)
            .expireAfterWrite(Duration.ofMinutes(2))
            .build();

    public RateLimitFilter(
            @Value("${researchscope.rate-limit.ai-requests-per-minute:30}") int aiRequestsPerMinute,
            @Value("${researchscope.rate-limit.ingestion-requests-per-minute:20}") int ingestionRequestsPerMinute
    ) {
        this.aiRequestsPerMinute = aiRequestsPerMinute;
        this.ingestionRequestsPerMinute = ingestionRequestsPerMinute;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String uri = request.getRequestURI();
        int limit = -1;
        String bucketGroup = null;

        if (uri.startsWith("/api/ai/")) {
            limit = aiRequestsPerMinute;
            bucketGroup = "ai";
        } else if (uri.startsWith("/api/ingestion/")) {
            limit = ingestionRequestsPerMinute;
            bucketGroup = "ingestion";
        }

        if (limit <= 0 || bucketGroup == null) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientKey = resolveClientKey(request) + ":" + bucketGroup;
        long currentWindowMinute = System.currentTimeMillis() / 60_000L;

        WindowCounter counter = counters.get(clientKey, k -> new WindowCounter(currentWindowMinute));
        int remaining = counter.tryAcquire(currentWindowMinute, limit);

        response.setHeader("X-RateLimit-Limit", String.valueOf(limit));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(Math.max(0, remaining)));

        if (remaining < 0) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", "60");
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write("{\"title\":\"Rate Limit Exceeded\",\"status\":429,\"detail\":\"Too many requests to " + bucketGroup + " endpoint. Please retry shortly.\"}");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String resolveClientKey(HttpServletRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getPrincipal() != null && !"anonymousUser".equals(auth.getPrincipal())) {
            return "user:" + auth.getPrincipal();
        }
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return "ip:" + forwarded.split(",")[0].trim();
        }
        return "ip:" + (request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown");
    }

    private static class WindowCounter {
        private volatile long window;
        private final AtomicInteger count = new AtomicInteger(0);

        WindowCounter(long window) {
            this.window = window;
        }

        synchronized int tryAcquire(long currentWindow, int limit) {
            if (this.window != currentWindow) {
                this.window = currentWindow;
                this.count.set(0);
            }
            int next = this.count.incrementAndGet();
            return limit - next;
        }
    }
}
