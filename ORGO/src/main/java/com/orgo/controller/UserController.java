package com.orgo.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import com.orgo.dto.CustomerRegistrationRequest;
import com.orgo.dto.FarmerRegistrationRequest;
import com.orgo.dto.FarmerProfileUpdateRequest;
import com.orgo.entity.Customer;
import com.orgo.entity.Farmer;
import com.orgo.entity.Farm;
import com.orgo.entity.User;
import com.orgo.entity.Admin;
import com.orgo.service.UserService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/users")
@CrossOrigin
public class UserController {

    private static final Pattern EMAIL_PATTERN = Pattern.compile(
            "^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$",
            Pattern.CASE_INSENSITIVE);

    @Autowired
    private UserService userService;

    @Autowired
    private PasswordEncoder passwordEncoder;


    // CUSTOMER REGISTRATION
    @PostMapping("/register")
    public ResponseEntity<?> registerCustomer(
            @Valid @RequestBody CustomerRegistrationRequest request) {

        try {
            userService.registerCustomer(request);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of(
                            "message",
                            "Customer registration successful"));

        } catch (IllegalArgumentException e) {

            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // FARMER REGISTRATION
    @PostMapping("/register/farmer")
    public ResponseEntity<?> registerFarmer(
            @Valid @RequestBody FarmerRegistrationRequest request) {

        try {
            userService.registerFarmer(request);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of(
                            "message",
                            "Farmer registration successful. Your account is pending approval."));

        } catch (IllegalArgumentException e) {

            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // CUSTOMER / FARMER / ADMIN LOGIN
    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody Map<String, String> request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {

        String loginId = request.get("email");

        if (loginId == null || loginId.isBlank()) {
            loginId = request.get("username");
        }

        String password = request.get("password");

        if (loginId == null || loginId.isBlank()
                || password == null || password.isBlank()) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message",
                            "Email and password are required"));
        }

        loginId = loginId.trim().toLowerCase();

        User user = userService.findByUsername(loginId);

        if (user == null) {
            user = userService.findByEmail(loginId);
        }

        if (user == null || user.getPassword() == null
                || !passwordEncoder.matches(
                        password, user.getPassword())) {

            SecurityContextHolder.clearContext();

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "message",
                            "Invalid email or password"));
        }

        String role = normalizeRole(user.getRole());

        List<SimpleGrantedAuthority> authorities = List.of(
                new SimpleGrantedAuthority("ROLE_" + role));

        org.springframework.security.core.userdetails.User principal =
                new org.springframework.security.core.userdetails.User(
                        user.getUsername(),
                        user.getPassword(),
                        authorities);

        Authentication authentication =
                new UsernamePasswordAuthenticationToken(
                        principal,
                        null,
                        authorities);

        SecurityContext context =
                SecurityContextHolder.createEmptyContext();

        context.setAuthentication(authentication);

        SecurityContextHolder.setContext(context);

        HttpSessionSecurityContextRepository repository =
                new HttpSessionSecurityContextRepository();

        repository.saveContext(
                context,
                httpRequest,
                httpResponse);

        Map<String, Object> response = new HashMap<>();

        response.put("id", user.getId());
        response.put("username", user.getUsername());
        response.put("email", user.getEmail());
        response.put("role", role);

        return ResponseEntity.ok(response);
    }

    // CURRENTLY LOGGED-IN USER + CUSTOMER/FARMER PROFILE
    // GET /api/users/me
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(
                        String.valueOf(authentication.getPrincipal()))) {

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "authenticated", false,
                            "message", "No user is logged in"));
        }

        String username = authentication.getName();

        User user = userService.findByUsername(username);

        if (user == null) {
            user = userService.findByEmail(username);
        }

        if (user == null) {

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "authenticated", false,
                            "message", "Logged-in user was not found"));
        }

        String role = normalizeRole(
                authentication.getAuthorities()
                        .stream()
                        .map(authority -> authority.getAuthority())
                        .filter(authority ->
                                authority.startsWith("ROLE_"))
                        .map(authority ->
                                authority.substring(5))
                        .findFirst()
                        .orElse(user.getRole()));

        Map<String, Object> response = new HashMap<>();

        response.put("authenticated", true);

        // User account ID
        response.put("id", user.getId());

        response.put("username", user.getUsername());
        response.put("email", user.getEmail());
        response.put("role", role);

        // CUSTOMER PROFILE
        if ("CUSTOMER".equals(role)) {

            Customer customer =
                    userService.getCustomerProfile(user.getId());

            if (customer != null) {

                // Customer table ID is distinct from the User account ID.
                response.put("customerId", customer.getId());

                response.put(
                        "fullName",
                        customer.getFullName());

                response.put(
                        "gender",
                        customer.getGender());
            }
        }

        // FARMER PROFILE
        else if ("FARMER".equals(role)) {

            Farmer farmer =
                    userService.getFarmerProfile(user.getId());

            if (farmer != null) {

                // Important: Farmer ID is different from User ID.
                response.put(
                        "farmerId",
                        farmer.getId());

                response.put(
                        "fullName",
                        farmer.getFullName());

                response.put(
                        "gender",
                        farmer.getGender());
            }
        }

        return ResponseEntity.ok(response);
    }

    // GET THE CURRENTLY AUTHENTICATED FARMER'S PROFILE
    // GET /api/users/me/farmer-profile
    @GetMapping("/me/farmer-profile")
    public ResponseEntity<?> getMyFarmerProfile(Authentication authentication) {
        User user = resolveAuthenticatedUser(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("authenticated", false,
                                 "message", "Please log in to view your profile."));
        }

        if (!"FARMER".equals(normalizeRole(user.getRole()))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "This profile is available to farmer accounts only."));
        }

        Farmer farmer = userService.getFarmerProfile(user.getId());
        if (farmer == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "A farmer profile was not found for this account."));
        }

        return ResponseEntity.ok(buildFarmerProfileResponse(user, farmer));
    }

    // UPDATE ONLY THE CURRENTLY AUTHENTICATED FARMER'S EDITABLE PROFILE FIELDS
    // PUT /api/users/me/farmer-profile
    @PutMapping("/me/farmer-profile")
    public ResponseEntity<?> updateMyFarmerProfile(
            Authentication authentication,
            @Valid @RequestBody FarmerProfileUpdateRequest request) {

        User user = resolveAuthenticatedUser(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("authenticated", false,
                                 "message", "Please log in to update your profile."));
        }

        if (!"FARMER".equals(normalizeRole(user.getRole()))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Only farmer accounts can update farmer profiles."));
        }

        Farmer updated = userService.updateFarmerProfile(user.getId(), request);
        if (updated == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "A farmer profile was not found for this account."));
        }

        return ResponseEntity.ok(buildFarmerProfileResponse(user, updated));
    }

    private User resolveAuthenticatedUser(Authentication authentication) {
        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(String.valueOf(authentication.getPrincipal()))) {
            return null;
        }

        String loginName = authentication.getName();
        User user = userService.findByUsername(loginName);
        if (user == null) {
            user = userService.findByEmail(loginName);
        }
        return user;
    }

    private Map<String, Object> buildFarmerProfileResponse(User user, Farmer farmer) {
        Map<String, Object> response = new HashMap<>();
        Farm farm = userService.getPrimaryFarm(farmer.getId());

        response.put("authenticated", true);
        response.put("id", user.getId());
        response.put("userId", user.getId());
        response.put("farmerId", farmer.getId());
        response.put("username", user.getUsername());
        response.put("email", user.getEmail());
        response.put("role", "FARMER");
        response.put("fullName", farmer.getFullName());
        response.put("phone", farmer.getPhone());
        response.put("gender", farmer.getGender());
        response.put("address", farmer.getAddress());
        response.put("farmName", farmer.getFarmName());
        response.put("location", farmer.getLocation());
        response.put("area", farmer.getArea());
        response.put("landUnit", farm != null && farm.getLandUnit() != null
                && !farm.getLandUnit().isBlank() ? farm.getLandUnit() : "Acres");
        response.put("farmingMethod", farmer.getFarmingMethod());
        response.put("mainCrops", farmer.getMainCrops());
        response.put("organicVerified", Boolean.TRUE.equals(farmer.getOrganicVerified()));
        response.put("status", farmer.getStatus());
        return response;
    }

    // GET THE CURRENTLY AUTHENTICATED ADMIN PROFILE
    // GET /api/users/me/admin-profile
    @GetMapping("/me/admin-profile")
    public ResponseEntity<?> getMyAdminProfile(Authentication authentication) {
        User user = resolveAuthenticatedUser(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("authenticated", false, "message", "Please log in to view your profile."));
        }
        if (!"ADMIN".equals(normalizeRole(user.getRole()))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "This profile is available to administrator accounts only."));
        }
        Admin admin = userService.getAdminProfile(user.getId());
        return ResponseEntity.ok(buildAdminProfileResponse(user, admin));
    }

    // UPDATE ONLY THE AUTHENTICATED ADMIN'S EDITABLE PROFILE FIELDS
    // PUT /api/users/me/admin-profile
    @PutMapping("/me/admin-profile")
    public ResponseEntity<?> updateMyAdminProfile(
            Authentication authentication,
            @RequestBody Map<String, String> request) {
        User user = resolveAuthenticatedUser(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("authenticated", false, "message", "Please log in to update your profile."));
        }
        if (!"ADMIN".equals(normalizeRole(user.getRole()))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Only administrator accounts can update this profile."));
        }

        String fullName = request.get("fullName");
        String phone = request.get("phone");
        String email = request.get("email");
        if (fullName == null || fullName.isBlank()
                || phone == null || phone.isBlank()
                || email == null || email.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Full name, phone number and email address are required."));
        }
        String normalizedEmail = email.trim().toLowerCase(java.util.Locale.ROOT);
        if (fullName.trim().length() > 120 || phone.trim().length() > 20
                || normalizedEmail.length() > 254
                || !EMAIL_PATTERN.matcher(normalizedEmail).matches()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Enter valid profile details and a valid email address."));
        }

        try {
            Admin saved = userService.updateAdminProfile(
                    user.getId(), fullName.trim(), phone.trim(), normalizedEmail);
            return ResponseEntity.ok(buildAdminProfileResponse(user, saved));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", e.getMessage()));
        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "This email address is already in use by another ORGO account."));
        }
    }

    private Map<String, Object> buildAdminProfileResponse(User user, Admin admin) {
        Map<String, Object> response = new HashMap<>();
        response.put("authenticated", true);
        response.put("id", user.getId());
        response.put("userId", user.getId());
        response.put("username", user.getUsername());
        response.put("email", user.getEmail());
        response.put("role", "ADMIN");
        response.put("fullName", admin != null && admin.getFullName() != null
                && !admin.getFullName().isBlank() ? admin.getFullName() : user.getUsername());
        response.put("phone", admin != null ? admin.getPhone() : null);
        return response;
    }

    // LOGOUT
    @PostMapping("/logout")
    public ResponseEntity<?> logout(
            HttpServletRequest request) {

        SecurityContextHolder.clearContext();

        HttpSession session =
                request.getSession(false);

        if (session != null) {
            session.invalidate();
        }

        return ResponseEntity.ok(
                Map.of(
                        "authenticated", false,
                        "message", "Logged out successfully"));
    }

    // GET USER BY USERNAME OR EMAIL
    @GetMapping("/{username}")
    public ResponseEntity<?> getUser(
            @PathVariable String username) {

        User user = userService.findByUsername(username);

        if (user == null) {
            user = userService.findByEmail(username);
        }

        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        Map<String, Object> response = new HashMap<>();

        response.put("id", user.getId());
        response.put("username", user.getUsername());
        response.put("email", user.getEmail());
        response.put("role", user.getRole());

        return ResponseEntity.ok(response);
    }

    // NORMALIZE USER ROLE
    private String normalizeRole(String value) {

        if (value == null || value.isBlank()) {
            return "USER";
        }

        String role = value.trim().toUpperCase();

        return role.startsWith("ROLE_")
                ? role.substring(5)
                : role;
    }
}