package com.vincent.oilmill.security;

import com.vincent.oilmill.repo.StaffUserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class JwtFilter extends OncePerRequestFilter {
    private final JwtService jwt;
    private final StaffUserRepository staff;

    public JwtFilter(JwtService jwt, StaffUserRepository staff) {
        this.jwt = jwt;
        this.staff = staff;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String header = req.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            JwtService.Principal p = jwt.verify(header.substring(7));
            List<GrantedAuthority> roles = p == null ? List.of() : rolesFor(p);
            if (!roles.isEmpty()) {
                var auth = new UsernamePasswordAuthenticationToken(p.subject(), null, roles);
                SecurityContextHolder.getContext().setAuthentication(auth);
            }
        }
        chain.doFilter(req, res);
    }

    private List<GrantedAuthority> rolesFor(JwtService.Principal p) {
        return switch (p.role()) {
            // Super admin can do everything an admin can, plus manage the admin team.
            case JwtService.SUPER_ADMIN -> List.of(new SimpleGrantedAuthority("ROLE_SUPER_ADMIN"), new SimpleGrantedAuthority("ROLE_ADMIN"));
            // Admin tokens stop working as soon as the account is disabled, removed or its password is reset.
            case JwtService.ADMIN -> staffStillValid(p) ? List.of(new SimpleGrantedAuthority("ROLE_ADMIN")) : List.of();
            case JwtService.CUSTOMER -> List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER"));
            default -> List.of();
        };
    }

    private boolean staffStillValid(JwtService.Principal p) {
        try {
            return staff.findById(Long.parseLong(p.subject()))
                    .map(s -> s.active && s.tokenVersion == p.version())
                    .orElse(false);
        } catch (NumberFormatException e) {
            return false; // tokens from before admin accounts existed
        }
    }
}
