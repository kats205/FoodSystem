using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs;
using FriedChicken.Api.Helpers;
using FriedChicken.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace FriedChicken.Api.Services;

public interface IAuthService
{
    Task<AuthResponse> LoginAsync(LoginRequest request);
    Task<AuthResponse> RegisterAsync(RegisterRequest request);
    Task<AuthUserDto> GetProfileAsync(long userId);
    Task<AuthUserDto> UpdateProfileAsync(long userId, UpdateProfileRequest request);
}

public class AuthService : IAuthService
{
    private readonly FriedChickenDbContext _context;
    private readonly IConfiguration _config;

    public AuthService(FriedChickenDbContext context, IConfiguration config)
    {
        _context = context;
        _config = config;
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == request.Email);
        if (user == null || !PasswordHasher.Verify(request.Password, user.PasswordHash))
        {
            throw new UnauthorizedAccessException("Email hoặc mật khẩu không chính xác.");
        }

        if (user.Status != "ACTIVE")
        {
            throw new UnauthorizedAccessException("Tài khoản của bạn đã bị khóa.");
        }

        return new AuthResponse
        {
            Token = GenerateJwtToken(user),
            User = MapToDto(user)
        };
    }

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request)
    {
        if (await _context.Users.AnyAsync(u => u.Email == request.Email))
        {
            throw new InvalidOperationException("Email này đã được đăng ký.");
        }

        var user = new User
        {
            FullName = request.FullName,
            Email = request.Email,
            PasswordHash = PasswordHasher.Hash(request.Password),
            Phone = request.Phone,
            DefaultAddress = request.DefaultAddress,
            Role = "USER",
            Status = "ACTIVE"
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();
        
        // Luôn tạo giỏ hàng trống khi tạo tài khoản USER
        var cart = new Cart { UserId = user.Id };
        _context.Carts.Add(cart);
        await _context.SaveChangesAsync();

        return new AuthResponse
        {
            Token = GenerateJwtToken(user),
            User = MapToDto(user)
        };
    }

    public async Task<AuthUserDto> GetProfileAsync(long userId)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null) throw new KeyNotFoundException("Không tìm thấy người dùng.");
        return MapToDto(user);
    }

    public async Task<AuthUserDto> UpdateProfileAsync(long userId, UpdateProfileRequest request)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null) throw new KeyNotFoundException("Không tìm thấy người dùng.");

        user.FullName = request.FullName;
        user.Phone = request.Phone;
        user.DefaultAddress = request.DefaultAddress;

        await _context.SaveChangesAsync();
        return MapToDto(user);
    }

    private string GenerateJwtToken(User user)
    {
        var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
        var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"],
            audience: _config["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddDays(7),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private static AuthUserDto MapToDto(User user)
    {
        return new AuthUserDto
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Phone = user.Phone,
            DefaultAddress = user.DefaultAddress,
            Role = user.Role,
            Status = user.Status
        };
    }
}
