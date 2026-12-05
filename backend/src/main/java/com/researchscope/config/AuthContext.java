package com.researchscope.config;

import com.researchscope.security.JwtAuthFilter;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class AuthContext {

    public static final String DEFAULT_USER_ID = "user_demo";

    public String getCurrentUserId(HttpServletRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getPrincipal() instanceof String principalId
                && !"anonymousUser".equals(principalId) && !principalId.isBlank()) {
            return principalId;
        }

        if (request != null) {
            Object attr = request.getAttribute(JwtAuthFilter.ATTR_USER_ID);
            if (attr instanceof String verifiedId && !verifiedId.isBlank()) {
                return verifiedId;
            }
        }

        return DEFAULT_USER_ID;
    }
}
