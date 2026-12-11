package com.orgo.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.orgo.entity.Farm;
import com.orgo.repository.FarmRepository;

@Service
public class FarmService {

    @Autowired
    private FarmRepository farmRepository;

    // Create Farm
    public Farm saveFarm(Farm farm) {
        return farmRepository.save(farm);
    }

    // Get All Farms
    public List<Farm> getAllFarms() {
        return farmRepository.findAll();
    }

    // Get Farms By Farmer ID
    public List<Farm> getFarmsByFarmerId(Long farmerId) {
        return farmRepository.findByFarmerId(farmerId);
    }

    // Get Farm By ID
    public Farm getFarmById(Long id) {
        return farmRepository.findById(id).orElse(null);
    }

    // Delete Farm
    public void deleteFarm(Long id) {
        farmRepository.deleteById(id);
    }
}