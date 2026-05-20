using FluentAssertions;
using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs;
using FriedChicken.Api.Models;
using FriedChicken.Api.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace FriedChicken.Tests;

public class AuthServiceTests
{
    private DbContextOptions<FriedChickenDbContext> GetInMemoryDbOptions()
    {
        return new DbContextOptionsBuilder<FriedChickenDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
    }

    private IConfiguration GetMockConfiguration()
    {
        var myConfiguration = new Dictionary<string, string>
        {
            {"Jwt:Key", "this_is_a_very_long_secret_key_for_testing_purposes_only"},
            {"Jwt:Issuer", "TestIssuer"},
            {"Jwt:Audience", "TestAudience"}
        };
        return new ConfigurationBuilder().AddInMemoryCollection(myConfiguration!).Build();
    }

    [Fact]
    public async Task RegisterAsync_WithValidData_CreatesUserAndCart()
    {
        // Arrange
        var options = GetInMemoryDbOptions();
        var config = GetMockConfiguration();
        
        using var context = new FriedChickenDbContext(options);
        var authService = new AuthService(context, config);

        var request = new RegisterRequest
        {
            Email = "test@example.com",
            Password = "password123",
            FullName = "Test User",
            Phone = "0123456789"
        };

        // Act
        var result = await authService.RegisterAsync(request);

        // Assert
        result.Should().NotBeNull();
        result.User.Email.Should().Be("test@example.com");

        var dbUser = await context.Users.FirstOrDefaultAsync(u => u.Email == "test@example.com");
        dbUser.Should().NotBeNull();
        dbUser!.FullName.Should().Be("Test User");
        dbUser.Status.Should().Be("ACTIVE");
        dbUser.Role.Should().Be("USER");

        var dbCart = await context.Carts.FirstOrDefaultAsync(c => c.UserId == dbUser.Id);
        dbCart.Should().NotBeNull("Cart should be created automatically upon registration");
    }

    [Fact]
    public async Task RegisterAsync_WithExistingEmail_ThrowsInvalidOperationException()
    {
        // Arrange
        var options = GetInMemoryDbOptions();
        using (var setupContext = new FriedChickenDbContext(options))
        {
            setupContext.Users.Add(new User 
            { 
                Email = "duplicate@example.com", 
                PasswordHash = "hash", 
                FullName = "Existing",
                Status = "ACTIVE",
                Role = "USER"
            });
            await setupContext.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var authService = new AuthService(context, GetMockConfiguration());

        var request = new RegisterRequest
        {
            Email = "duplicate@example.com",
            Password = "newpassword",
            FullName = "New User"
        };

        // Act
        Func<Task> act = async () => await authService.RegisterAsync(request);

        // Assert
        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Email này đã được đăng ký.");
    }

    [Fact]
    public async Task LoginAsync_WithValidCredentials_ReturnsAuthResponseWithToken()
    {
        // Arrange
        var options = GetInMemoryDbOptions();
        var hashedPassword = FriedChicken.Api.Helpers.PasswordHasher.Hash("password123");

        using (var setupContext = new FriedChickenDbContext(options))
        {
            setupContext.Users.Add(new User 
            { 
                Email = "login@example.com", 
                PasswordHash = hashedPassword, 
                FullName = "Login User",
                Status = "ACTIVE",
                Role = "USER"
            });
            await setupContext.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var authService = new AuthService(context, GetMockConfiguration());

        var request = new LoginRequest
        {
            Email = "login@example.com",
            Password = "password123"
        };

        // Act
        var result = await authService.LoginAsync(request);

        // Assert
        result.Should().NotBeNull();
        result.Token.Should().NotBeNullOrEmpty();
        result.User.Email.Should().Be("login@example.com");
    }

    [Fact]
    public async Task LoginAsync_WithInvalidPassword_ThrowsUnauthorizedAccessException()
    {
        // Arrange
        var options = GetInMemoryDbOptions();
        var hashedPassword = FriedChicken.Api.Helpers.PasswordHasher.Hash("password123");

        using (var setupContext = new FriedChickenDbContext(options))
        {
            setupContext.Users.Add(new User 
            { 
                Email = "wrongpass@example.com", 
                PasswordHash = hashedPassword, 
                FullName = "Wrong Pass",
                Status = "ACTIVE",
                Role = "USER"
            });
            await setupContext.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var authService = new AuthService(context, GetMockConfiguration());

        var request = new LoginRequest
        {
            Email = "wrongpass@example.com",
            Password = "wrongpassword"
        };

        // Act
        Func<Task> act = async () => await authService.LoginAsync(request);

        // Assert
        await act.Should().ThrowAsync<UnauthorizedAccessException>()
            .WithMessage("Email hoặc mật khẩu không chính xác.");
    }
}
