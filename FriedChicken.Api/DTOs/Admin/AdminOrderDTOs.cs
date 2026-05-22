using System.ComponentModel.DataAnnotations;

namespace FriedChicken.Api.DTOs.Admin;

public class UpdateOrderStatusRequest
{
    [Required] public string Status { get; set; } = string.Empty;
}

public class CancelOrderAdminRequest
{
    [Required] public string Reason { get; set; } = string.Empty;
}

public class AdminUserDto
{
    public long Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string Role { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}

public class CreateAdminUserRequest
{
    [Required] public string FullName { get; set; } = string.Empty;
    [Required] [EmailAddress] public string Email { get; set; } = string.Empty;
    [Required] [MinLength(6)] public string Password { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? DefaultAddress { get; set; }
    [Required] public string Role { get; set; } = "USER";
}
