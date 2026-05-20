using System.Security.Claims;

namespace FriedChicken.Api.Helpers;

public static class CurrentUserHelper
{
    public static long GetUserId(ClaimsPrincipal user)
    {
        var claim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? throw new UnauthorizedAccessException("NameIdentifier claim missing.");
        return long.Parse(claim);
    }

    public static string GetRole(ClaimsPrincipal user) =>
        user.FindFirst(ClaimTypes.Role)?.Value ?? string.Empty;

    public static string GetEmail(ClaimsPrincipal user) =>
        user.FindFirst(ClaimTypes.Email)?.Value ?? string.Empty;
}
