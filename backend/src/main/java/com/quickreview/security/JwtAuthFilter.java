package com.quickreview.security;

import com.quickreview.entity.TenantMember;
import com.quickreview.entity.User;
import com.quickreview.repository.TenantMemberRepository;
import com.quickreview.repository.UserRepository;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final TenantMemberRepository tenantMemberRepository;

    public JwtAuthFilter(JwtService jwtService, UserRepository userRepository, TenantMemberRepository tenantMemberRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.tenantMemberRepository = tenantMemberRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7).trim();
            try {
                Claims claims = jwtService.parseClaims(token);
                UUID userId = UUID.fromString(claims.getSubject());
                User user = userRepository.findById(userId).orElse(null);
                if (user != null && user.isActive()) {
                    // Resolve tenant membership strictly from database - never trust client headers/body
                    TenantMember membership = tenantMemberRepository
                            .findFirstByUserIdOrderByCreatedAtAsc(user.getId())
                            .orElse(null);
                    if (membership != null) {
                        TenantPrincipal principal = new TenantPrincipal(
                                user.getId(),
                                membership.getTenantId(),
                                user.getEmail(),
                                user.getFullName(),
                                membership.getRole()
                        );
                        var auth = new UsernamePasswordAuthenticationToken(
                                principal,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_" + membership.getRole()))
                        );
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    }
                }
            } catch (Exception ignored) {
                SecurityContextHolder.clearContext();
            }
        }
        filterChain.doFilter(request, response);
    }
}
