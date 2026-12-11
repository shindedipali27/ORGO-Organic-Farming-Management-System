
package com.orgo.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;

@Configuration
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Shared repository for login session
    @Bean
    public HttpSessionSecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            HttpSessionSecurityContextRepository securityContextRepository)
            throws Exception {

        http
            .csrf(csrf -> csrf.disable())

            // Session-based authentication
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
            )

            // Save and load authentication from HTTP session
            .securityContext(context -> context
                .securityContextRepository(securityContextRepository)
                .requireExplicitSave(true)
            )

            .authorizeHttpRequests(auth -> auth

                // =========================================
                // PUBLIC PRODUCT IMAGES
                // =========================================
                .requestMatchers("/uploads/products/**").permitAll()

                // Certification documents contain farmer-submitted records.
                .requestMatchers("/uploads/organic-certificates/**")
                    .hasAnyRole("FARMER", "ADMIN")

                // =========================================
                // PUBLIC FRONTEND PAGES AND STATIC FILES
                // =========================================
                .requestMatchers(
                    "/",
                    "/index.html",
                    "/html/**",
                    "/css/**",
                    "/js/**",
                    "/images/**",
                    "/Images/**",
                    "/assets/**",
                    "/fonts/**",
                    "/favicon.ico"
                ).permitAll()

                // =========================================
                // PUBLIC REGISTRATION AND LOGIN
                // =========================================
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/users/register",
                    "/api/users/register/farmer",
                    "/api/users/login",
                    "/api/farmers",
                    "/api/customers"
                ).permitAll()

                // ADMIN PROFILE — only the authenticated ADMIN may read or update it.
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/users/me/admin-profile"
                ).hasRole("ADMIN")
                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/users/me/admin-profile"
                ).hasRole("ADMIN")

                // CURRENT USER CHECK
                // Controller itself checks authentication
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/users/me"
                ).permitAll()

                // LOGOUT
                // Controller invalidates the current session
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/users/logout"
                ).permitAll()

                // =========================================
                // PUBLIC PRODUCT BROWSING
                // =========================================
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/products",
                    "/api/products/filter",
                    "/api/products/search",
                    "/api/products/organic-status",
                    "/api/products/price-range",
                    "/api/products/**"
                ).permitAll()

                // =========================================
                // PUBLIC CATEGORIES, GUIDES AND REVIEWS
                // =========================================
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/categories/**",
                    "/api/guides/**",
                    "/api/reviews",
                    "/api/reviews/product/**",
                    "/api/reviews/**"
                ).permitAll()

                // =========================================
                // ADMIN APIs
                // =========================================
                .requestMatchers("/api/admin/**")
                    .hasRole("ADMIN")

                .requestMatchers("/api/admins/**")
                    .hasRole("ADMIN")

                // =========================================
                // FARMER DASHBOARD
                // =========================================
                .requestMatchers("/api/farmer/**")
                    .hasRole("FARMER")

                // Farmer approval, rejection and blocking
                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/farmers/*/approve",
                    "/api/farmers/*/reject",
                    "/api/farmers/*/block"
                ).hasRole("ADMIN")

                // Farmer management
                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/farmers/**"
                ).hasAnyRole("FARMER", "ADMIN")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/farmers/**"
                ).hasAnyRole("FARMER", "ADMIN")

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/farmers/**"
                ).hasRole("ADMIN")

                // =========================================
                // FARM AND CROP APIs
                // =========================================
                .requestMatchers("/api/farms/**")
                    .hasAnyRole("FARMER", "ADMIN")

                .requestMatchers("/api/crops/**")
                    .hasAnyRole("FARMER", "ADMIN")

                // =========================================
                // PRODUCT MANAGEMENT
                // =========================================
                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/products/*/approve",
                    "/api/products/*/reject"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/products"
                ).hasRole("FARMER")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/products/**"
                ).hasRole("FARMER")

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/products/**"
                ).hasRole("FARMER")

                // =========================================
                // CUSTOMER APIs
                // =========================================
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/customers/**"
                ).hasAnyRole("CUSTOMER", "ADMIN")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/customers/**"
                ).hasRole("CUSTOMER")

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/customers/**"
                ).hasRole("ADMIN")

                // =========================================
                // CART AND WISHLIST
                // =========================================
                .requestMatchers("/api/cart/**")
                    .hasRole("CUSTOMER")

                .requestMatchers("/api/wishlist/**")
                    .hasRole("CUSTOMER")

                // =========================================
                // CHECKOUT
                // =========================================
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/checkouts"
                ).hasRole("CUSTOMER")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/checkouts/customer/**"
                ).hasRole("CUSTOMER")

                .requestMatchers("/api/checkouts/**")
                    .hasRole("ADMIN")

                // =========================================
                // REVIEW MANAGEMENT
                // =========================================
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/reviews"
                ).hasRole("CUSTOMER")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/reviews/customer/**"
                ).hasRole("CUSTOMER")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/reviews/**"
                ).hasRole("CUSTOMER")

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/reviews/**"
                ).hasRole("CUSTOMER")

                // =========================================
                // ORDERS
                // =========================================
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/orders"
                ).hasRole("CUSTOMER")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/orders/customer/**"
                ).hasRole("CUSTOMER")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/orders/*"
                ).hasAnyRole("CUSTOMER", "FARMER", "ADMIN")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/orders/*/status"
                ).hasAnyRole("FARMER", "ADMIN")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/orders"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/orders/**"
                ).hasRole("CUSTOMER")

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/orders/**"
                ).hasRole("ADMIN")

                // =========================================
                // ORDER ITEMS
                // =========================================
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/order-items/farmer/**"
                ).hasRole("FARMER")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/order-items/farmer/**"
                ).hasRole("FARMER")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/order-items/order/**"
                ).hasAnyRole("CUSTOMER", "FARMER", "ADMIN")

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/order-items"
                ).hasRole("CUSTOMER")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/order-items/*"
                ).hasAnyRole("CUSTOMER", "FARMER", "ADMIN")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/order-items"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/order-items/**"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/order-items/**"
                ).hasRole("ADMIN")

                // =========================================
                // CROP RECOMMENDATIONS
                // =========================================
                .requestMatchers("/api/recommendations/**")
                    .hasRole("FARMER")

                // =========================================
                // ORGANIC VERIFICATION
                // =========================================
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/organic-verifications/upload",
                    "/api/organic-verifications"
                ).hasRole("FARMER")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/organic-verifications/my"
                ).hasRole("FARMER")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/organic-verifications/farmer/**"
                ).hasRole("FARMER")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/organic-verifications/product/**",
                    "/api/organic-verifications/*"
                ).hasAnyRole("FARMER", "ADMIN")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/organic-verifications",
                    "/api/organic-verifications/status/**"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/organic-verifications/*/approve",
                    "/api/organic-verifications/*/reject"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/organic-verifications/**"
                ).hasRole("ADMIN")

                // =========================================
                // NOTIFICATIONS
                // =========================================
                .requestMatchers("/api/notifications/mine/**")
                    .hasAnyRole("CUSTOMER", "FARMER", "ADMIN")

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/notifications"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/notifications"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/notifications/user/**",
                    "/api/notifications/*"
                ).hasRole("ADMIN")

                // Generic edits can change owner IDs, so keep them admin-only.
                // Users update their own notifications through /mine/**.
                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/notifications/**"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/notifications/**"
                ).hasRole("ADMIN")

                // =========================================
                // CONTACT US MESSAGES
                // =========================================
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/contact-messages"
                ).hasAnyRole("CUSTOMER", "FARMER", "ADMIN")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/contact-messages"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/contact-messages/*/status"
                ).hasRole("ADMIN")

                // =========================================
                // ALL OTHER APIs REQUIRE AUTHENTICATION
                // =========================================
                .anyRequest().authenticated()
            )

            .httpBasic(httpBasic -> httpBasic.disable())
            .formLogin(formLogin -> formLogin.disable());

        return http.build();
    }
}
