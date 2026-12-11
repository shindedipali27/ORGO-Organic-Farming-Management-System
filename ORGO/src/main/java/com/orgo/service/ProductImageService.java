package com.orgo.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ProductImageService {

    private static final Set<String> ALLOWED_EXTENSIONS =
            Set.of(".jpg", ".jpeg", ".png", ".webp");

    private static final long MAX_FILE_SIZE =
            10L * 1024 * 1024;

    private static final Path UPLOAD_DIRECTORY =
            Path.of("uploads", "products").toAbsolutePath().normalize();

    public String uploadProductImage(MultipartFile image)
            throws IOException {

        if (image == null || image.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please select a product image.");
        }

        if (image.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException(
                    "Image size must not exceed 10 MB.");
        }

        String originalName = image.getOriginalFilename();

        if (originalName == null || originalName.isBlank()) {
            throw new IllegalArgumentException(
                    "Invalid image filename.");
        }

        String fileName = Path.of(originalName)
                .getFileName()
                .toString();

        int dotIndex = fileName.lastIndexOf(".");

        if (dotIndex < 0) {
            throw new IllegalArgumentException(
                    "Image must have a valid file extension.");
        }

        String extension = fileName.substring(dotIndex)
                .toLowerCase(Locale.ROOT);

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException(
                    "Only JPG, JPEG, PNG and WEBP images are allowed.");
        }

        String contentType = image.getContentType();

        if (contentType == null
                || !Set.of(
                        "image/jpeg",
                        "image/png",
                        "image/webp")
                        .contains(contentType.toLowerCase(Locale.ROOT))) {

            throw new IllegalArgumentException(
                    "Invalid image file type.");
        }

        Files.createDirectories(UPLOAD_DIRECTORY);

        String uniqueName = UUID.randomUUID() + extension;

        Path destination = UPLOAD_DIRECTORY
                .resolve(uniqueName)
                .normalize();

        if (!destination.startsWith(UPLOAD_DIRECTORY)) {
            throw new IllegalArgumentException(
                    "Invalid image path.");
        }

        image.transferTo(destination);

        return "/uploads/products/" + uniqueName;
    }
}