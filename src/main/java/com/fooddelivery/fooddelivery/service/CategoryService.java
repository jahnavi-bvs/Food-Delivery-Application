package com.fooddelivery.fooddelivery.service;

import com.fooddelivery.fooddelivery.dto.CategoryRequest;
import com.fooddelivery.fooddelivery.entity.Category;
import com.fooddelivery.fooddelivery.exception.ConflictException;
import com.fooddelivery.fooddelivery.exception.ResourceNotFoundException;
import com.fooddelivery.fooddelivery.repository.CategoryRepository;
import com.fooddelivery.fooddelivery.repository.FoodRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final FoodRepository foodRepository;

    public CategoryService(CategoryRepository categoryRepository,
                           FoodRepository foodRepository) {
        this.categoryRepository = categoryRepository;
        this.foodRepository = foodRepository;
    }

    public Category addCategory(CategoryRequest request) {
        Category category = new Category();
        apply(category, request);
        category.setActive(request.getActive() == null || request.getActive());
        return categoryRepository.save(category);
    }

    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    public Category getCategoryById(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
    }

    public Category updateCategory(Long id, CategoryRequest request) {
        Category existingCategory = getCategoryById(id);

        apply(existingCategory, request);
        if (request.getActive() != null) {
            existingCategory.setActive(request.getActive());
        }

        return categoryRepository.save(existingCategory);
    }

    public void deleteCategory(Long id) {
        Category existingCategory = getCategoryById(id);

        if (foodRepository.existsByCategoryId(id)) {
            throw new ConflictException(
                    "This category still has foods. Move or delete them first, or mark the category inactive.");
        }

        categoryRepository.delete(existingCategory);
    }

    private void apply(Category category, CategoryRequest request) {
        category.setName(request.getName().trim());
        category.setDescription(request.getDescription() == null ? null : request.getDescription().trim());
        category.setImageUrl(request.getImageUrl() == null || request.getImageUrl().isBlank()
                ? null : request.getImageUrl().trim());
    }
}
