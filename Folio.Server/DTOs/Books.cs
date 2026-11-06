namespace Folio.Server.DTOs;


public sealed record BookFilterRequest(
    string? Query = null,
    string? Author = null,
    int? MinPageCount = null,
    int? MaxPageCount = null);

public sealed record CreateBookRequest(
    string Title,
    string? Author,
    int PageCount,
    string? Thumbnail = null,
    string? GoogleVolumeId = null);

public sealed record UpdateBookRequest(
    string? Title = null,
    string? Author = null,
    int? PageCount = null,
    string? Thumbnail = null,
    string? GoogleVolumeId = null);

public sealed record BookResponse(
    Guid Id,
    string Title,
    string? Author,
    int PageCount,
    string? Thumbnail);

// Minimal shapes for the Google Books volumes endpoint.
internal sealed record GoogleVolume(
    string Id,
    GoogleVolumeInfo? VolumeInfo);

internal sealed record GoogleVolumeInfo(
    string? Title,
    string[]? Authors,
    int? PageCount,
    GoogleImageLinks? ImageLinks,
    GoogleIndustryIdentifier[]? IndustryIdentifiers);

internal sealed record GoogleImageLinks(
    string? Thumbnail);

internal sealed record GoogleIndustryIdentifier(
    string? Type,
    string? Identifier);
