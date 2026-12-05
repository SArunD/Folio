using System.ComponentModel.DataAnnotations;

namespace Folio.Server.DTOs;

public sealed record CreateUserRequest(
    [Required, StringLength(50, MinimumLength = 3)] string Username,
    [Required, EmailAddress] string Email,
    [Required, StringLength(100, MinimumLength = 12)]
    [RegularExpression(@"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\da-zA-Z]).{12,}$",
        ErrorMessage = "Password must be at least 12 characters and include upper case, lower case, a digit, and a symbol.")]
    string Password);

public sealed record UpdateUserRequest(
    [StringLength(50, MinimumLength = 3)] string? Username = null,
    [EmailAddress] string? Email = null,
    [StringLength(100, MinimumLength = 12)]
    [RegularExpression(@"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\da-zA-Z]).{12,}$",
        ErrorMessage = "Password must be at least 12 characters and include upper case, lower case, a digit, and a symbol.")]
    string? Password = null);

public sealed record UserResponse(
    Guid Id,
    string Username,
    string Email,
    Role Role,
    DateTime CreatedAt,
    DateTime UpdatedAt);

public sealed record SetRoleRequest(
    Role Role);
