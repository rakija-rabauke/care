package com.backend.backend.security;

import com.backend.backend.user.AppUserRepository;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.CredentialsExpiredException;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.CsrfConfigurer;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;

@Configuration
public class SecurityConfig {
    @Bean
    SecurityFilterChain api(HttpSecurity http, AppUserRepository users) throws Exception {
        // god bless claude 🙏
        return http
                .authorizeHttpRequests(a -> a
                        .requestMatchers("/api/register", "/api/login", "/api/test").permitAll()
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers("/api/admin/**").hasRole("admin")
                        .requestMatchers("/api/cared-persons", "/api/helpers/*").hasRole("relative")
                        .requestMatchers("/api/me/stats", "/api/me/volunteer-profile").hasRole("volunteer")
                        .requestMatchers("/api/conversations/**").hasAnyRole("relative", "volunteer")
                        .anyRequest().authenticated())
                .csrf(CsrfConfigurer::spa)
                .formLogin(f -> f.loginProcessingUrl("/api/login").usernameParameter("email")
                        .successHandler((req, res, auth) -> res.setStatus(204))
                        .failureHandler((req, res, ex) -> res.setStatus(ex instanceof CredentialsExpiredException ? 423 : 401)))
                .logout(l -> l.logoutUrl("/api/logout").logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler()))
                .addFilterBefore((req, res, chain) -> {
                    if (isBlocked(users)) ((HttpServletResponse) res).setStatus(401);
                    else chain.doFilter(req, res);
                }, AuthorizationFilter.class)
                .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .build();
    }
    /** Somebody who was blocked while being logged in */
    private static boolean isBlocked(AppUserRepository users) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getPrincipal() instanceof CurrentUser me && users.existsByIdAndBlockedTrue(me.id());
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    UserDetailsService userDetailsService(AppUserRepository users) {
        return email -> users.findByEmail(email)
                .map(u -> new CurrentUser(u.getId(), u.getEmail(), u.getPasswordHash(), u.getRole(), u.isBlocked()))
                .orElseThrow(() -> new UsernameNotFoundException("unknown user"));
    }
}
