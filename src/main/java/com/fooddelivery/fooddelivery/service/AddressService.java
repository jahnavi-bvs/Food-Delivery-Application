package com.fooddelivery.fooddelivery.service;

import com.fooddelivery.fooddelivery.dto.AddressRequest;
import com.fooddelivery.fooddelivery.entity.Address;
import com.fooddelivery.fooddelivery.entity.User;
import com.fooddelivery.fooddelivery.exception.ConflictException;
import com.fooddelivery.fooddelivery.exception.ForbiddenException;
import com.fooddelivery.fooddelivery.exception.ResourceNotFoundException;
import com.fooddelivery.fooddelivery.repository.AddressRepository;
import com.fooddelivery.fooddelivery.repository.OrderRepository;
import com.fooddelivery.fooddelivery.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AddressService {

    private final AddressRepository addressRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;

    public AddressService(AddressRepository addressRepository,
                          UserRepository userRepository,
                          OrderRepository orderRepository) {
        this.addressRepository = addressRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
    }

    // Add address using logged-in user's email
    public Address addMyAddress(AddressRequest request, String email) {

        User user = findUser(email);

        Address address = new Address();
        apply(address, request);
        address.setUser(user);

        return addressRepository.save(address);
    }

    // Get addresses of logged-in user
    public List<Address> getMyAddresses(String email) {

        User user = findUser(email);

        return addressRepository.findByUserId(user.getId());
    }

    // Old method - kept for admin use (endpoint restricted to ADMIN)
    public Address addAddress(AddressRequest request, Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found with id: " + userId));

        Address address = new Address();
        apply(address, request);
        address.setUser(user);

        return addressRepository.save(address);
    }

    // Old method - kept for admin use (endpoint restricted to ADMIN)
    public List<Address> getUserAddresses(Long userId) {
        return addressRepository.findByUserId(userId);
    }

    // Get address by ID - only the owner can view it
    public Address getAddressById(Long addressId, String email) {

        return findOwnedAddress(addressId, email);
    }

    // Update address - only the owner can update it
    public Address updateAddress(Long addressId, AddressRequest request, String email) {

        Address existingAddress = findOwnedAddress(addressId, email);

        apply(existingAddress, request);

        return addressRepository.save(existingAddress);
    }

    // Delete address - only the owner can delete it
    @Transactional
    public void deleteAddress(Long addressId, String email) {

        Address address = findOwnedAddress(addressId, email);

        // Orders keep a reference to their delivery address, so it must not be removed
        if (orderRepository.existsByAddressId(addressId)) {
            throw new ConflictException(
                    "This address is used by existing orders and cannot be deleted. You can edit it instead.");
        }

        addressRepository.delete(address);
    }

    private Address findOwnedAddress(Long addressId, String email) {

        User user = findUser(email);

        Address address = addressRepository.findById(addressId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Address not found with id: " + addressId
                        ));

        if (address.getUser() == null || !address.getUser().getId().equals(user.getId())) {
            throw new ForbiddenException("Address does not belong to this user");
        }

        return address;
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found with email: " + email));
    }

    private void apply(Address address, AddressRequest request) {
        address.setHouseNumber(request.getHouseNumber().trim());
        address.setStreet(request.getStreet().trim());
        address.setCity(request.getCity().trim());
        address.setState(request.getState().trim());
        address.setPincode(request.getPincode().trim());
        address.setLandmark(request.getLandmark() == null || request.getLandmark().isBlank()
                ? null : request.getLandmark().trim());
    }
}
