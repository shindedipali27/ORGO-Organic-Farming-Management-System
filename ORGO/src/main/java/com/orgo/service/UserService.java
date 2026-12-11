package com.orgo.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

import com.orgo.dto.CustomerRegistrationRequest;
import com.orgo.dto.FarmerRegistrationRequest;
import com.orgo.dto.FarmerProfileUpdateRequest;
import com.orgo.entity.Customer;
import com.orgo.entity.Farmer;
import com.orgo.entity.Farm;
import com.orgo.entity.User;
import com.orgo.entity.Admin;
import com.orgo.repository.CustomerRepository;
import com.orgo.repository.FarmerRepository;
import com.orgo.repository.FarmRepository;
import com.orgo.repository.UserRepository;
import com.orgo.repository.AdminRepository;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AdminRepository adminRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private FarmerRepository farmerRepository;

    @Autowired
    private FarmRepository farmRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private NotificationService notificationService;

    // REGISTER USER
    public User registerUser(User user) {
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return userRepository.save(user);
    }

    // REGISTER CUSTOMER
    @Transactional
    public User registerCustomer(CustomerRegistrationRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByUsername(email) || userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("An account with this email already exists.");
        }

        User user = new User();
        user.setUsername(email);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole("CUSTOMER");
        User savedUser = userRepository.save(user);

        Customer customer = new Customer();
        customer.setUserId(savedUser.getId());
        customer.setFullName(request.getFullName().trim());
        customer.setPhone(request.getPhone().trim());
        customer.setAddress(request.getAddress().trim());
        customer.setGender(request.getGender().trim().toUpperCase());
        customerRepository.save(customer);
        notificationService.notifyAdmins("New Customer Registration",
                customer.getFullName() + " has registered as a customer.", "CUSTOMER");
        return savedUser;
    }

    // REGISTER FARMER
    @Transactional
    public User registerFarmer(FarmerRegistrationRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByUsername(email) || userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("An account with this email already exists.");
        }

        User user = new User();
        user.setUsername(email);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole("FARMER");
        User savedUser = userRepository.save(user);

        Farmer farmer = new Farmer();
        farmer.setUserId(savedUser.getId());
        farmer.setFullName(request.getFullName().trim());
        farmer.setPhone(request.getPhone().trim());
        farmer.setGender(request.getGender().trim().toUpperCase());
        farmer.setAddress(request.getAddress().trim());
        farmer.setFarmName(request.getFarmName().trim());
        farmer.setLocation(request.getFarmLocation().trim());
        farmer.setArea(request.getLandArea());
        farmer.setFarmingMethod(request.getFarmingType().trim());
        farmer.setMainCrops(request.getMainCrops().trim());
        farmer.setOrganicVerified(false);
        farmer.setStatus("PENDING");
        Farmer savedFarmer = farmerRepository.save(farmer);

        Farm farm = new Farm();
        farm.setFarmerId(savedFarmer.getId());
        farm.setFarmName(request.getFarmName().trim());
        farm.setLocation(request.getFarmLocation().trim());
        farm.setArea(request.getLandArea());
        farm.setLandUnit(request.getLandUnit().trim());
        farm.setFarmingMethod(request.getFarmingType().trim());
        farmRepository.save(farm);
        notificationService.notifyAdmins("New Farmer Registration",
                savedFarmer.getFullName() + " registered and is waiting for approval.", "FARMER");
        return savedUser;
    }

    // GET CUSTOMER PROFILE FOR AUTHENTICATED USER
    public Customer getCustomerProfile(Long userId) {
        return customerRepository.findByUserId(userId);
    }

    // GET FARMER PROFILE FOR AUTHENTICATED USER
    public Farmer getFarmerProfile(Long userId) {
        return farmerRepository.findFirstByUserIdOrderByIdAsc(userId);
    }

    // GET THE PRIMARY FARM RECORD FOR A FARMER
    public Farm getPrimaryFarm(Long farmerId) {
        if (farmerId == null) {
            return null;
        }
        List<Farm> farms = farmRepository.findByFarmerId(farmerId);
        return farms == null || farms.isEmpty() ? null : farms.get(0);
    }

    /**
     * Update editable fields for a farmer identified by the authenticated
     * account's user ID. Ownership, approval status and organic verification
     * are deliberately never accepted from the request.
     */
    @Transactional
    public Farmer updateFarmerProfile(Long userId, FarmerProfileUpdateRequest request) {
        if (userId == null || request == null) {
            return null;
        }

        Farmer farmer = getFarmerProfile(userId);
        if (farmer == null) {
            return null;
        }

        farmer.setFullName(request.getFullName().trim());
        farmer.setPhone(request.getPhone().trim());
        farmer.setGender(request.getGender().trim().toUpperCase());
        farmer.setAddress(request.getAddress().trim());
        farmer.setFarmName(request.getFarmName().trim());
        farmer.setLocation(request.getLocation().trim());
        farmer.setArea(request.getArea());
        farmer.setFarmingMethod(request.getFarmingMethod().trim());
        farmer.setMainCrops(request.getMainCrops().trim());

        // Save the Farmer entity used by the profile, then keep the primary
        // Farm entity in sync because the dashboard reads from the farms table.
        Farmer savedFarmer = farmerRepository.save(farmer);
        Farm farm = getPrimaryFarm(savedFarmer.getId());
        if (farm == null) {
            farm = new Farm();
            farm.setFarmerId(savedFarmer.getId());
        }
        farm.setFarmName(savedFarmer.getFarmName());
        farm.setLocation(savedFarmer.getLocation());
        farm.setArea(savedFarmer.getArea());
        farm.setLandUnit(request.getLandUnit().trim());
        farm.setFarmingMethod(savedFarmer.getFarmingMethod());
        farmRepository.save(farm);

        return savedFarmer;
    }

    public Admin getAdminProfile(Long userId) {
        return userId == null ? null : adminRepository.findByUserId(userId);
    }

    /**
     * Update the authenticated administrator's account email and profile
     * details together. The username is deliberately left unchanged because
     * the current session principal and existing backend lookups use it.
     */
    @Transactional
    public Admin updateAdminProfile(Long userId, String fullName, String phone, String email) {
        if (userId == null) {
            throw new IllegalArgumentException("Administrator account was not found.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Administrator account was not found."));

        String normalizedEmail = email.trim().toLowerCase(java.util.Locale.ROOT);

        User emailOwner = userRepository.findByEmail(normalizedEmail);
        if (emailOwner != null && !userId.equals(emailOwner.getId())) {
            throw new IllegalArgumentException("This email address is already linked to another ORGO account.");
        }

        // Login checks username before email. Prevent an email from colliding
        // with another account's username, which could route login incorrectly.
        User usernameOwner = userRepository.findByUsername(normalizedEmail);
        if (usernameOwner != null && !userId.equals(usernameOwner.getId())) {
            throw new IllegalArgumentException("This email address conflicts with an existing ORGO username.");
        }

        user.setEmail(normalizedEmail);
        userRepository.save(user);

        Admin admin = adminRepository.findByUserId(userId);
        if (admin == null) {
            admin = new Admin();
            admin.setUserId(userId);
        }
        admin.setFullName(fullName.trim());
        admin.setPhone(phone.trim());
        return adminRepository.save(admin);
    }

    // FIND USER BY USERNAME
    public User findByUsername(String username) {
        if (username == null || username.isBlank()) {
            return null;
        }
        return userRepository.findByUsername(username.trim());
    }

    // FIND USER BY EMAIL
    public User findByEmail(String email) {
        if (email == null || email.isBlank()) {
            return null;
        }
        return userRepository.findByEmail(email.trim().toLowerCase());
    }
}
