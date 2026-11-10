using System.Globalization;
using System.Linq.Expressions;
using System.Reflection;

namespace Folio.Server.Extensions;

public static class QueryableExtensions
{
    // Applies each entry whose key matches an entity property (case-insensitive) as equality.
    // Unknown keys and unparseable values are ignored.
    public static IQueryable<T> ApplyFilter<T>(this IQueryable<T> source, IReadOnlyDictionary<string, string> filters)
    {
        if (filters.Count == 0) return source;

        var parameter = Expression.Parameter(typeof(T), "e");
        Expression? predicate = null;

        var properties = typeof(T).GetProperties(BindingFlags.Public | BindingFlags.Instance);
        var propertyMap = properties.ToDictionary(p => p.Name, p => p, StringComparer.OrdinalIgnoreCase);

        foreach (var (key, val) in filters)
        {
            if (string.IsNullOrWhiteSpace(val)) continue;
            if (!propertyMap.TryGetValue(key, out var property)) continue;

            var targetType = Nullable.GetUnderlyingType(property.PropertyType) ?? property.PropertyType;
            if (!TryConvert(val, targetType, out var value)) continue;

            Expression access = Expression.Property(parameter, property);
            Expression constant = Expression.Constant(value, targetType);
            if (property.PropertyType != targetType)
            {
                constant = Expression.Convert(constant, property.PropertyType);
            }

            Expression equals = Expression.Equal(access, constant);
            predicate = predicate is null ? equals : Expression.AndAlso(predicate, equals);
        }

        return predicate is null
            ? source
            : source.Where(Expression.Lambda<Func<T, bool>>(predicate, parameter));
    }

    private static bool TryConvert(string val, Type type, out object? value)
    {
        if (type == typeof(string)) { value = val; return true; }
        if (type == typeof(Guid))
        {
            if (Guid.TryParse(val, out var guid)) { value = guid; return true; }
            value = null;
            return false;
        }
        if (type.IsEnum)
        {
            if (Enum.TryParse(type, val, ignoreCase: true, out var parsed)) { value = parsed; return true; }
            value = null;
            return false;
        }

        try
        {
            value = Convert.ChangeType(val, type, CultureInfo.InvariantCulture);
            return true;
        }
        catch
        {
            value = null;
            return false;
        }
    }
}
