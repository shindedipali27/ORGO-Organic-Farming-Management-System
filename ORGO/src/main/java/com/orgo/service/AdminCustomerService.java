package com.orgo.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.orgo.entity.Customer;
import com.orgo.repository.CustomerRepository;
import com.orgo.repository.UserRepository;
import com.orgo.entity.User;

@Service
public class AdminCustomerService {

    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;

    public AdminCustomerService(
            CustomerRepository customerRepository,
            UserRepository userRepository) {
        this.customerRepository = customerRepository;
        this.userRepository = userRepository;
    }

    // Populate the display-only email from the linked users record.
    private Customer addUserEmail(Customer customer) {
        if (customer == null) {
            return null;
        }

        if (customer.getUserId() != null) {
            userRepository.findById(customer.getUserId())
                    .map(User::getEmail)
                    .ifPresent(customer::setEmail);
        }

        return customer;
    }

    // Get all customers
    public List<Customer> getAllCustomers() {
        return customerRepository.findAll()
                .stream()
                .map(this::addUserEmail)
                .toList();
    }

    // Get customer by ID
    public Customer getCustomerById(Long id) {
        return addUserEmail(customerRepository.findById(id).orElse(null));
    }

    // Update customer
    public Customer updateCustomer(Long id, Customer customer) {

        Customer existingCustomer =
                customerRepository.findById(id).orElse(null);

        if (existingCustomer == null) {
            return null;
        }

        existingCustomer.setUserId(customer.getUserId());
        existingCustomer.setFullName(customer.getFullName());
        existingCustomer.setPhone(customer.getPhone());
        existingCustomer.setAddress(customer.getAddress());

        return customerRepository.save(existingCustomer);
    }

    // Delete customer
    public boolean deleteCustomer(Long id) {

        if (!customerRepository.existsById(id)) {
            return false;
        }

        customerRepository.deleteById(id);
        return true;
    }
}