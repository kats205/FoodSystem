using FluentAssertions;
using FriedChicken.Api.Data;
using FriedChicken.Api.Models;
using FriedChicken.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Tests;

public class MenuServiceTests
{
    private DbContextOptions<FriedChickenDbContext> GetInMemoryDbOptions()
    {
        return new DbContextOptionsBuilder<FriedChickenDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
    }

    [Fact]
    public async Task GetActiveCategoriesAsync_ReturnsOnlyActiveAndNonDeletedCategories()
    {
        // Arrange
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Categories.AddRange(
                new Category { Name = "Active 1", IsActive = true, DeletedAt = null },
                new Category { Name = "Active 2", IsActive = true, DeletedAt = null },
                new Category { Name = "Inactive", IsActive = false, DeletedAt = null },
                new Category { Name = "Deleted", IsActive = true, DeletedAt = DateTime.UtcNow }
            );
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var menuService = new MenuService(context);

        // Act
        var result = await menuService.GetActiveCategoriesAsync();

        // Assert
        result.Should().HaveCount(2);
        result.Select(c => c.Name).Should().Contain(new[] { "Active 1", "Active 2" });
        result.Select(c => c.Name).Should().NotContain("Inactive");
        result.Select(c => c.Name).Should().NotContain("Deleted");
    }

    [Fact]
    public async Task GetActiveProductsByCategoryAsync_ReturnsProductsAndVariants()
    {
        // Arrange
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            var category = new Category { Id = 1, Name = "Chicken", IsActive = true };
            contextSetup.Categories.Add(category);

            var product = new Product 
            { 
                Id = 10, 
                CategoryId = 1, 
                Name = "Fried Chicken Drumstick", 
                IsAvailable = true, 
                DeletedAt = null 
            };
            contextSetup.Products.Add(product);

            contextSetup.ProductVariants.AddRange(
                new ProductVariant { Id = 101, ProductId = 10, SellableItemId = 1001, Size = "M", Sauce = "Spicy", Price = 30000, DeletedAt = null },
                new ProductVariant { Id = 102, ProductId = 10, SellableItemId = 1002, Size = "L", Sauce = "Spicy", Price = 40000, DeletedAt = null },
                new ProductVariant { Id = 103, ProductId = 10, SellableItemId = 1003, Size = "S", Sauce = "Sweet", Price = 25000, DeletedAt = DateTime.UtcNow } // Deleted
            );

            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var menuService = new MenuService(context);

        // Act
        var result = await menuService.GetActiveProductsByCategoryAsync(1);

        // Assert
        result.Should().HaveCount(1);
        var prodDto = result.First();
        prodDto.Name.Should().Be("Fried Chicken Drumstick");
        prodDto.Variants.Should().HaveCount(2);
        prodDto.Variants.Select(v => v.Size).Should().Contain(new[] { "M", "L" });
        prodDto.Variants.Select(v => v.Size).Should().NotContain("S");
    }
}
