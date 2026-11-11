namespace Folio.Server.DTOs;

public sealed record CreateUserBookRequest(
    Guid BookId,
    Status Status,
    int CurrentPage = 0,
    int? Rating = null,
    string? Review = null,
    string? Notes = null,
    DateTime? StartedAt = null,
    DateTime? FinishedAt = null);

public sealed record UpdateUserBookRequest(
    Status? Status = null,
    int? CurrentPage = null,
    int? Rating = null,
    string? Review = null,
    string? Notes = null,
    DateTime? StartedAt = null,
    DateTime? FinishedAt = null);

public sealed record ImportUserBookRequest(
    string? GoogleVolumeId = null,
    string? Isbn = null,
    string? Title = null,
    string? Author = null,
    Status Status = Status.WantToRead,
    int CurrentPage = 0,
    int? Rating = null,
    string? Review = null,
    string? Notes = null,
    DateTime? StartedAt = null,
    DateTime? FinishedAt = null);

public sealed record UserBookResponse(
    Guid Id,
    BookResponse Book,
    Status Status,
    int CurrentPage,
    int? Rating,
    string? Review,
    string? Notes,
    DateTime? StartedAt,
    DateTime? FinishedAt);
