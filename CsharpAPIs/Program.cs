using Microsoft.AspNetCore.Identity.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);
var port = Environment.GetEnvironmentVariable("PORT") ?? "5010";
builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

builder.Services.AddOpenApi("v2", options =>
{
    options.OpenApiVersion = OpenApiSpecVersion.OpenApi3_0;

    options.AddDocumentTransformer((document, context, cancellationToken) =>
    {
        document.Info.Title = "My Greeting API";
        document.Info.Version = "2.0.0";
        return Task.CompletedTask;
    });
});
builder.Services.AddCors(options =>
{
    options.AddPolicy("GitHubPages", policy =>
        policy.WithOrigins("https://jesuschua.github.io")
            .AllowAnyMethod()
            .AllowAnyHeader());
});

var app = builder.Build();
app.UseCors("GitHubPages");

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(
            Path.Combine(app.Environment.ContentRootPath, "node_modules", "swagger-ui-dist")),
        RequestPath = "/swagger-ui"
    });

    app.MapGet("", () => Results.Content("""
        <!DOCTYPE html>
        <html>
        <head>
            <link rel="stylesheet" href="/swagger-ui/swagger-ui.css">
            <meta charset="utf-8">
        </head>
        <body>
            <div id="swagger-ui"></div>
            <script src="/swagger-ui/swagger-ui-bundle.js"></script>
            <script>
                SwaggerUIBundle({
                    url: "/openapi/v2.json",
                    dom_id: "#swagger-ui"
                });
            </script>
        </body>
        </html>
        """, "text/html")).ExcludeFromDescription();
}

app.MapGet("/greet", (string? name, CancellationToken cancellationToken) =>
{
    string greeting = CreateGreeting(name);
    return TypedResults.Ok(new GreetingResponse(greeting));
})
.WithName("GetGreeting")
.WithSummary("Creates a greeting.");

static string CreateGreeting(string? name)
{
    if (string.IsNullOrWhiteSpace(name))
        name = "Guest";

    return $"Hello, {name}!";
}

app.MapGet("/isprime", (long num, CancellationToken cancellationToken) =>
{
    return IsPrime.Checker(num);
});

app.MapGet("/prime-factors", (long num, CancellationToken cancellationToken) =>
{
    return PrimeFactors.PrimeFactorGetter(num);
});

app.MapGet("/prime-explorer",
    Results<Ok<PrimeExplorerResponse>, BadRequest<PrimeExplorerError>> (
        long num,
        CancellationToken cancellationToken) =>
{
    if (num < 2)
    {
        return TypedResults.BadRequest(
            new PrimeExplorerError("Enter an integer of 2 or greater."));
    }

    return TypedResults.Ok(PrimeFactorization.Explore(num));
})
.WithName("GetPrimeExplorer")
.WithSummary("Returns prime status, grouped factors, and a factor tree.")
.Produces<PrimeExplorerResponse>(StatusCodes.Status200OK)
.Produces<PrimeExplorerError>(StatusCodes.Status400BadRequest);

app.MapGet("/text-art",
    Results<Ok<TextArtResponse>, BadRequest<TextArtError>> (
        string? text,
        CancellationToken cancellationToken) =>
{
    if (string.IsNullOrWhiteSpace(text))
    {
        return TypedResults.BadRequest(new TextArtError("Enter text to generate artwork."));
    }

    return TypedResults.Ok(TextArtGenerator.Generate(text));
})
.WithName("GetTextArt")
.WithSummary("Generates four deterministic text-art patterns.")
.WithDescription("Uses SHA-256 and fixed rendering rules to turn text into flow, Voronoi, branching, and Hilbert SVG geometry.")
.Produces<TextArtResponse>(StatusCodes.Status200OK)
.Produces<TextArtError>(StatusCodes.Status400BadRequest);

app.MapPost("/fourier-analysis",
    Results<Ok<FourierAnalysisResponse>, BadRequest<FourierAnalysisError>> (
        FourierAnalysisRequest request,
        CancellationToken cancellationToken) =>
{
    if (request.Points is null || request.Points.Count < 8)
    {
        return TypedResults.BadRequest(
            new FourierAnalysisError("Draw at least eight points before analyzing."));
    }

    if (request.Points.Count > 10_000)
    {
        return TypedResults.BadRequest(
            new FourierAnalysisError("The drawing contains too many points."));
    }

    return TypedResults.Ok(FourierAnalysis.Analyze(request.Points));
})
.WithName("AnalyzeFourierDrawing")
.WithSummary("Analyzes a freehand drawing with a discrete Fourier transform.")
.Produces<FourierAnalysisResponse>(StatusCodes.Status200OK)
.Produces<FourierAnalysisError>(StatusCodes.Status400BadRequest);

app.Run();

public class IsPrime
{
    public static PrimeResult Checker(long num)
    {
        if (num < 2)
        {
            return new PrimeResult(false, null, null);
        }
        else if (num == 2)
        {
            return new PrimeResult(true, null, null);
        }
        else if (num % 2 == 0)
        {
            return new PrimeResult(false, 2, num / 2);
        }
        else for (long i = 3; i < Math.Sqrt(num) + 1; i += 2)
        {
            if (num % i == 0)
            {
                return new PrimeResult(
                    false,
                    i,
                    num / i
                );
            }
        }
        return new PrimeResult(true, null, null);
    }
}

class PrimeFactors
{
    public static List<long> PrimeFactorGetter(long num)
    {
        List<long> results = [];

        PrimeResult NumPrimeResult = IsPrime.Checker(num);
        if (NumPrimeResult.IsPrime)
        {
            return [num];
        }
        else
            while (num % 2 == 0)
            {
                results.Add(2);
                num = num / 2;
            }
        long numDivisor = 3;
        while (numDivisor <= num)
        {
            while (num % numDivisor == 0)
            {
                results.Add(numDivisor);
                num /= numDivisor;
            }
            numDivisor += 2;
        }
        return results;
    }

}

public sealed record PrimeResult(bool IsPrime, long? FirstFactor, long? SecondFactor);
public sealed record GreetingResponse(string Message);

/// <summary>Describes an invalid prime-explorer request.</summary>
public sealed record PrimeExplorerError(string Message);

/// <summary>Contains grouped prime factorization and a visual factor tree.</summary>
public sealed record PrimeExplorerResponse(
    long Number,
    bool IsPrime,
    string Factorization,
    IReadOnlyList<PrimeFactorGroupResponse> Groups,
    IReadOnlyList<long> PrimeAxis,
    IReadOnlyList<long> Factors,
    PrimeFactorTreeNodeResponse Tree);

/// <summary>Represents one prime and its exponent.</summary>
public sealed record PrimeFactorGroupResponse(long Prime, int Exponent);

/// <summary>Represents a node in a prime factorization tree.</summary>
public sealed record PrimeFactorTreeNodeResponse(
    long Value,
    bool IsPrime,
    PrimeFactorTreeNodeResponse? Left,
    PrimeFactorTreeNodeResponse? Right);

/// <summary>Creates prime-explorer responses.</summary>
public static class PrimeFactorization
{
    public static PrimeExplorerResponse Explore(long number)
    {
        var factors = new List<long>();
        var remainder = number;

        while (remainder % 2 == 0)
        {
            factors.Add(2);
            remainder /= 2;
        }

        for (var divisor = 3L; divisor <= remainder / divisor; divisor += 2)
        {
            while (remainder % divisor == 0)
            {
                factors.Add(divisor);
                remainder /= divisor;
            }
        }

        if (remainder > 1)
        {
            factors.Add(remainder);
        }

        var groups = factors
            .GroupBy(factor => factor)
            .Select(group => new PrimeFactorGroupResponse(group.Key, group.Count()))
            .ToList();

        var factorization = groups.Count == 0
            ? number.ToString()
            : string.Join(" × ", groups.Select(group =>
                group.Exponent == 1
                    ? group.Prime.ToString()
                    : $"{group.Prime}^{group.Exponent}"));

        return new PrimeExplorerResponse(
            number,
            factors.Count == 1 && factors[0] == number,
            factorization,
            groups,
            CreatePrimeAxis(groups),
            factors,
            CreateTree(number));
    }

    private static IReadOnlyList<long> CreatePrimeAxis(
        IReadOnlyList<PrimeFactorGroupResponse> groups)
    {
        var axis = Enumerable.Range(2, 28)
            .Where(candidate => IsPrimeValue(candidate))
            .Select(candidate => (long)candidate)
            .Take(12)
            .ToHashSet();

        foreach (var group in groups)
        {
            axis.Add(group.Prime);
        }

        return axis.Order().ToList();
    }

    private static PrimeFactorTreeNodeResponse CreateTree(long value)
    {
        if (IsPrimeValue(value))
        {
            return new PrimeFactorTreeNodeResponse(value, true, null, null);
        }

        var factor = SmallestFactor(value);
        return new PrimeFactorTreeNodeResponse(
            value,
            false,
            CreateTree(factor),
            CreateTree(value / factor));
    }

    private static long SmallestFactor(long value)
    {
        if (value % 2 == 0) return 2;
        for (var divisor = 3L; divisor <= value / divisor; divisor += 2)
        {
            if (value % divisor == 0) return divisor;
        }
        return value;
    }

    private static bool IsPrimeValue(long value)
    {
        if (value < 2) return false;
        if (value == 2) return true;
        if (value % 2 == 0) return false;
        for (var divisor = 3L; divisor <= value / divisor; divisor += 2)
        {
            if (value % divisor == 0) return false;
        }
        return true;
    }
}

/// <summary>Contains the points captured by a freehand Fourier drawing.</summary>
public sealed record FourierAnalysisRequest
{
    public required IReadOnlyList<FourierPointResponse> Points { get; init; }
}

/// <summary>Describes an invalid Fourier analysis request.</summary>
public sealed record FourierAnalysisError(string Message);

/// <summary>Contains one two-dimensional point in a Fourier drawing.</summary>
public sealed record FourierPointResponse(double X, double Y);

/// <summary>Contains one Fourier coefficient and its polar representation.</summary>
public sealed record FourierCoefficientResponse(
    double Real,
    double Imaginary,
    int Frequency,
    double Amplitude,
    double Phase);

/// <summary>Contains the result of analyzing a freehand Fourier drawing.</summary>
public sealed record FourierAnalysisResponse(
    IReadOnlyList<FourierPointResponse> ResampledPoints,
    IReadOnlyList<FourierCoefficientResponse> Coefficients,
    IReadOnlyList<double> Likenesses,
    int? GoodEnoughStep);

/// <summary>Calculates Fourier coefficients and likeness scores for a drawing.</summary>
public static class FourierAnalysis
{
    private const int SampleCount = 128;

    public static FourierAnalysisResponse Analyze(IReadOnlyList<FourierPointResponse> points)
    {
        var resampled = ResampleByLength(points, SampleCount);
        var periodic = new List<FourierPointResponse>(resampled.Count * 2);
        periodic.AddRange(resampled);
        for (var index = resampled.Count - 1; index >= 0; index--)
        {
            periodic.Add(resampled[index]);
        }

        var coefficients = CalculateFourier(periodic);
        var likenesses = new List<double>(coefficients.Count);
        int? goodEnoughStep = null;

        for (var count = 1; count <= coefficients.Count; count++)
        {
            var likeness = CalculateLikeness(coefficients, count, resampled);
            likenesses.Add(likeness);
            if (likeness > 95 && goodEnoughStep is null)
            {
                goodEnoughStep = count;
            }
        }

        return new FourierAnalysisResponse(resampled, coefficients, likenesses, goodEnoughStep);
    }

    private static IReadOnlyList<FourierPointResponse> ResampleByLength(
        IReadOnlyList<FourierPointResponse> points,
        int count)
    {
        if (points.Count < 2)
        {
            return points;
        }

        var lengths = new double[points.Count];
        for (var index = 1; index < points.Count; index++)
        {
            lengths[index] = lengths[index - 1] +
                Distance(points[index - 1], points[index]);
        }

        var totalLength = lengths[^1];
        if (totalLength == 0)
        {
            return Enumerable.Repeat(points[0], count).ToList();
        }

        var result = new List<FourierPointResponse>(count);
        var segment = 1;
        for (var index = 0; index < count; index++)
        {
            var target = index * totalLength / count;
            while (segment < lengths.Length - 1 && lengths[segment] < target)
            {
                segment++;
            }

            var start = points[segment - 1];
            var end = points[segment];
            var span = lengths[segment] - lengths[segment - 1];
            var fraction = span == 0
                ? 0
                : (target - lengths[segment - 1]) / span;

            result.Add(new FourierPointResponse(
                start.X + (end.X - start.X) * fraction,
                start.Y + (end.Y - start.Y) * fraction));
        }

        return result;
    }

    private static IReadOnlyList<FourierCoefficientResponse> CalculateFourier(
        IReadOnlyList<FourierPointResponse> points)
    {
        var minX = points.Min(point => point.X);
        var maxX = points.Max(point => point.X);
        var minY = points.Min(point => point.Y);
        var maxY = points.Max(point => point.Y);
        var centerX = (minX + maxX) / 2;
        var centerY = (minY + maxY) / 2;
        var coefficients = new List<FourierCoefficientResponse>(points.Count);

        for (var frequency = -(points.Count / 2); frequency < points.Count / 2; frequency++)
        {
            var real = 0d;
            var imaginary = 0d;
            for (var sample = 0; sample < points.Count; sample++)
            {
                var angle = 2 * Math.PI * frequency * sample / points.Count;
                var x = points[sample].X - centerX;
                var y = points[sample].Y - centerY;
                real += x * Math.Cos(angle) + y * Math.Sin(angle);
                imaginary += -x * Math.Sin(angle) + y * Math.Cos(angle);
            }

            real /= points.Count;
            imaginary /= points.Count;
            coefficients.Add(new FourierCoefficientResponse(
                real,
                imaginary,
                frequency,
                Math.Sqrt(real * real + imaginary * imaginary),
                Math.Atan2(imaginary, real)));
        }

        return coefficients
            .OrderByDescending(coefficient => coefficient.Amplitude)
            .ToList();
    }

    private static double CalculateLikeness(
        IReadOnlyList<FourierCoefficientResponse> coefficients,
        int coefficientCount,
        IReadOnlyList<FourierPointResponse> targetPoints)
    {
        var periodicTarget = new List<FourierPointResponse>(targetPoints.Count * 2);
        periodicTarget.AddRange(targetPoints);
        for (var index = targetPoints.Count - 1; index >= 0; index--)
        {
            periodicTarget.Add(targetPoints[index]);
        }

        var xs = periodicTarget.Select(point => point.X).ToList();
        var ys = periodicTarget.Select(point => point.Y).ToList();
        var centerX = (xs.Min() + xs.Max()) / 2;
        var centerY = (ys.Min() + ys.Max()) / 2;
        var width = xs.Max() - xs.Min();
        var height = ys.Max() - ys.Min();
        var characteristicLength = Math.Max(Math.Sqrt(width * width + height * height), 1);
        var reconstructed = new List<FourierPointResponse>(240);

        for (var index = 0; index < 240; index++)
        {
            var time = index / 240d;
            var reconstructedX = 0d;
            var reconstructedY = 0d;
            for (var coefficientIndex = 0;
                 coefficientIndex < coefficientCount;
                 coefficientIndex++)
            {
                var coefficient = coefficients[coefficientIndex];
                var angle = 2 * Math.PI * coefficient.Frequency * time +
                    coefficient.Phase;
                reconstructedX += coefficient.Amplitude * Math.Cos(angle);
                reconstructedY += coefficient.Amplitude * Math.Sin(angle);
            }
            reconstructed.Add(new FourierPointResponse(reconstructedX, reconstructedY));
        }

        var targetNormalized = periodicTarget
            .Select(point => new FourierPointResponse(
                (point.X - centerX) / characteristicLength,
                (point.Y - centerY) / characteristicLength))
            .ToList();
        var reconstructionNormalized = reconstructed
            .Select(point => new FourierPointResponse(
                point.X / characteristicLength,
                point.Y / characteristicLength))
            .ToList();

        var targetCells = Rasterize(targetNormalized);
        var reconstructionCells = Rasterize(reconstructionNormalized);
        var overlap = targetCells.Count(cell => reconstructionCells.Contains(cell));
        if (targetCells.Count == 0 || reconstructionCells.Count == 0)
        {
            return 0;
        }

        var diceSimilarity =
            2d * overlap / (targetCells.Count + reconstructionCells.Count);
        return Math.Min(100, Math.Max(0, diceSimilarity * 100));
    }

    private static HashSet<int> Rasterize(IReadOnlyList<FourierPointResponse> points)
    {
        const int gridSize = 96;
        const int gridOffset = gridSize / 2;
        const double gridScale = gridSize * 0.42;
        var cells = new HashSet<int>();

        for (var index = 1; index < points.Count; index++)
        {
            var startX = points[index - 1].X * gridScale + gridOffset;
            var startY = points[index - 1].Y * gridScale + gridOffset;
            var endX = points[index].X * gridScale + gridOffset;
            var endY = points[index].Y * gridScale + gridOffset;
            var steps = Math.Max(
                1,
                (int)Math.Ceiling(Math.Max(
                    Math.Abs(endX - startX),
                    Math.Abs(endY - startY))));

            for (var step = 0; step <= steps; step++)
            {
                var fraction = step / (double)steps;
                var x = (int)Math.Round(startX + (endX - startX) * fraction);
                var y = (int)Math.Round(startY + (endY - startY) * fraction);

                if (x < 0 || y < 0 || x >= gridSize || y >= gridSize)
                {
                    continue;
                }

                for (var row = -1; row <= 1; row++)
                {
                    for (var column = -1; column <= 1; column++)
                    {
                        var pixelX = x + column;
                        var pixelY = y + row;
                        if (pixelX >= 0 &&
                            pixelY >= 0 &&
                            pixelX < gridSize &&
                            pixelY < gridSize)
                        {
                            cells.Add(pixelY * gridSize + pixelX);
                        }
                    }
                }
            }
        }

        return cells;
    }

    private static double Distance(
        FourierPointResponse first,
        FourierPointResponse second)
    {
        var deltaX = first.X - second.X;
        var deltaY = first.Y - second.Y;
        return Math.Sqrt(deltaX * deltaX + deltaY * deltaY);
    }
}

/// <summary>Describes an invalid text-art request.</summary>
public sealed record TextArtError(string Message);

/// <summary>Describes a complete deterministic text-art scene.</summary>
public sealed record TextArtResponse(
    string NormalizedText,
    string Seed,
    IReadOnlyList<string> Palette,
    FlowPatternResponse Flow,
    VoronoiPatternResponse Voronoi,
    BranchPatternResponse Branching,
    HilbertPatternResponse Hilbert);

/// <summary>Contains deterministic seeded flow lines.</summary>
public sealed record FlowPatternResponse(IReadOnlyList<ArtPathResponse> Paths);

/// <summary>Contains deterministic Voronoi-style circles.</summary>
public sealed record VoronoiPatternResponse(IReadOnlyList<ArtCircleResponse> Circles);

/// <summary>Contains deterministic recursive branch lines.</summary>
public sealed record BranchPatternResponse(IReadOnlyList<ArtLineResponse> Lines);

/// <summary>Contains a deterministic Hilbert curve traversal.</summary>
public sealed record HilbertPatternResponse(IReadOnlyList<ArtPointResponse> Points);

/// <summary>Represents an SVG path.</summary>
public sealed record ArtPathResponse(
    IReadOnlyList<ArtPointResponse> Points,
    string Color,
    double Width,
    double Opacity);

/// <summary>Represents an SVG circle.</summary>
public sealed record ArtCircleResponse(
    double X,
    double Y,
    double Radius,
    string Color,
    double Opacity);

/// <summary>Represents an SVG line.</summary>
public sealed record ArtLineResponse(
    double X1,
    double Y1,
    double X2,
    double Y2,
    string Color,
    double Width);

/// <summary>Represents a two-dimensional artwork point.</summary>
public sealed record ArtPointResponse(double X, double Y);

/// <summary>Generates repeatable geometric artwork scenes from text.</summary>
public static class TextArtGenerator
{
    private const double Width = 500;
    private const double Height = 500;

    public static TextArtResponse Generate(string text)
    {
        var normalized = Normalize(text);
        var digest = System.Security.Cryptography.SHA256.HashData(
            System.Text.Encoding.UTF8.GetBytes(normalized));
        var seed = Convert.ToHexString(digest).ToLowerInvariant();
        var palette = CreatePalette(digest);
        var flowRandom = new DeterministicRandom(BitConverter.ToUInt32(digest, 0));
        var voronoiRandom = new DeterministicRandom(BitConverter.ToUInt32(digest, 4));
        var branchRandom = new DeterministicRandom(BitConverter.ToUInt32(digest, 8));

        return new TextArtResponse(
            normalized,
            seed,
            palette,
            CreateFlow(digest, palette, flowRandom),
            CreateVoronoi(digest, palette, voronoiRandom),
            CreateBranches(digest, palette, branchRandom),
            CreateHilbert(digest));
    }

    private static string Normalize(string text) =>
        string.Join(' ', text.Normalize(System.Text.NormalizationForm.FormC)
            .Trim()
            .ToLowerInvariant()
            .Split((char[])null!, StringSplitOptions.RemoveEmptyEntries));

    private static string[] CreatePalette(byte[] digest)
    {
        var baseHue = digest[0] * 360d / 256d;
        var accentHue = (baseHue + 28 + digest[1] * 0.35d) % 360d;
        var coolHue = (baseHue + 150 + digest[2] * 0.30d) % 360d;
        var warmHue = (baseHue + 325 + digest[3] * 0.20d) % 360d;
        var neutralHue = (baseHue + 205 + digest[4] * 0.18d) % 360d;

        return
        [
            HslToHex(baseHue, 54 + digest[5] % 22, 28 + digest[6] % 12),
            HslToHex(accentHue, 58 + digest[7] % 20, 48 + digest[8] % 16),
            HslToHex(coolHue, 42 + digest[9] % 24, 62 + digest[10] % 14),
            HslToHex(warmHue, 64 + digest[11] % 18, 58 + digest[12] % 15),
            HslToHex(neutralHue, 26 + digest[13] % 28, 72 + digest[14] % 12)
        ];
    }

    private static string HslToHex(double hue, double saturation, double lightness)
    {
        var s = saturation / 100d;
        var l = lightness / 100d;
        var chroma = (1d - Math.Abs(2d * l - 1d)) * s;
        var section = ((hue % 360d) + 360d) % 360d / 60d;
        var x = chroma * (1d - Math.Abs(section % 2d - 1d));
        var (r1, g1, b1) = section switch
        {
            < 1 => (chroma, x, 0d),
            < 2 => (x, chroma, 0d),
            < 3 => (0d, chroma, x),
            < 4 => (0d, x, chroma),
            < 5 => (x, 0d, chroma),
            _ => (chroma, 0d, x)
        };
        var offset = l - chroma / 2d;
        return $"#{(byte)Math.Round((r1 + offset) * 255):X2}{(byte)Math.Round((g1 + offset) * 255):X2}{(byte)Math.Round((b1 + offset) * 255):X2}";
    }

    private static FlowPatternResponse CreateFlow(
        byte[] digest,
        IReadOnlyList<string> palette,
        DeterministicRandom random)
    {
        var paths = new List<ArtPathResponse>();
        var mode = digest[3] % 3;
        var pathCount = 180 + digest[4] % 281;
        var stepCount = 14 + digest[5] % 29;
        var scale = 55 + digest[6] % 58;
        var baseAngle = digest[7] / 256d * Math.PI * 2d;

        for (var i = 0; i < pathCount; i++)
        {
            var x = mode == 1
                ? random.NextDouble() * Width
                : (random.NextDouble() * 1.25 - 0.125) * Width;
            var y = mode == 2
                ? random.NextDouble() * Height
                : (random.NextDouble() * 1.25 - 0.125) * Height;
            var points = new List<ArtPointResponse> { new(x, y) };

            for (var step = 0; step < stepCount; step++)
            {
                var noise = Noise(x / scale, y / scale, digest[2]);
                var angle = mode switch
                {
                    0 => noise * Math.PI * 1.8 + baseAngle,
                    1 => baseAngle + noise * 0.9 + Math.Sin(y / 58d) * 0.65,
                    _ => baseAngle + Math.Atan2(y - Height / 2d, x - Width / 2d) * 0.72 + noise * 0.65
                };
                var stepSize = 3.5 + random.NextDouble() * (4.5 + digest[8] % 9);
                x += Math.Cos(angle) * stepSize;
                y += Math.Sin(angle) * stepSize;
                points.Add(new ArtPointResponse(x, y));
            }

            paths.Add(new ArtPathResponse(
                points,
                palette[i % palette.Count],
                0.45 + random.NextDouble() * (1.8 + digest[9] % 5),
                0.12 + random.NextDouble() * 0.58));
        }

        return new FlowPatternResponse(paths);
    }

    private static VoronoiPatternResponse CreateVoronoi(
        byte[] digest,
        IReadOnlyList<string> palette,
        DeterministicRandom random)
    {
        var pointCount = 24 + digest[10] % 55;
        var points = Enumerable.Range(0, pointCount)
            .Select(_ => new ArtPointResponse(random.NextDouble() * Width, random.NextDouble() * Height))
            .ToArray();
        var circles = new List<ArtCircleResponse>();
        var spacing = 16 + digest[11] % 13;
        var radiusBase = 7 + digest[12] % 16;
        var radiusRange = 20 + digest[13] % 36;

        for (var y = -spacing; y < Height + spacing; y += spacing)
        {
            for (var x = -spacing; x < Width + spacing; x += spacing)
            {
                var nearest = 0;
                var distance = double.PositiveInfinity;
                for (var i = 0; i < points.Length; i++)
                {
                    var candidate = Math.Pow(points[i].X - x, 2) + Math.Pow(points[i].Y - y, 2);
                    if (candidate < distance)
                    {
                        distance = candidate;
                        nearest = i;
                    }
                }

                circles.Add(new ArtCircleResponse(
                    x + (random.NextDouble() - 0.5) * spacing,
                    y + (random.NextDouble() - 0.5) * spacing,
                    radiusBase + random.NextDouble() * radiusRange,
                    palette[nearest % palette.Count],
                    0.28 + random.NextDouble() * 0.42));
            }
        }

        return new VoronoiPatternResponse(circles);
    }

    private static BranchPatternResponse CreateBranches(
        byte[] digest,
        IReadOnlyList<string> palette,
        DeterministicRandom random)
    {
        var lines = new List<ArtLineResponse>();
        var trunkCount = 3 + digest[14] % 7;
        var depth = 6 + digest[15] % 5;
        var baseLength = 48 + digest[16] % 38;
        var baseAngle = -Math.PI / 2 + (digest[17] - 128) / 256d * 0.9;

        for (var i = 0; i < trunkCount; i++)
        {
            var x = 35 + (i + random.NextDouble()) * (430d / Math.Max(1, trunkCount - 1));
            AddBranch(
                lines,
                x,
                500,
                baseAngle + (random.NextDouble() - 0.5) * 0.65,
                baseLength + random.NextDouble() * 30,
                depth,
                palette[i % palette.Count],
                random);
        }
        return new BranchPatternResponse(lines);
    }

    private static void AddBranch(
        List<ArtLineResponse> lines,
        double x,
        double y,
        double angle,
        double length,
        int depth,
        string color,
        DeterministicRandom random)
    {
        if (depth == 0 || length < 3) return;
        var x2 = x + Math.Cos(angle) * length;
        var y2 = y + Math.Sin(angle) * length;
        lines.Add(new ArtLineResponse(
            x,
            y,
            x2,
            y2,
            color,
            Math.Max(0.5, depth * 0.8)));

        var spread = 0.38 + random.NextDouble() * 0.42;
        AddBranch(lines, x2, y2, angle - spread, length * (0.68 + random.NextDouble() * 0.12),
            depth - 1, color, random);
        AddBranch(lines, x2, y2, angle + spread, length * (0.68 + random.NextDouble() * 0.12),
            depth - 1, color, random);
        if (random.NextDouble() > 0.72)
        {
            AddBranch(lines, x2, y2, angle + (random.NextDouble() - 0.5) * 0.8,
                length * 0.58, depth - 1, color, random);
        }
    }

    private static HilbertPatternResponse CreateHilbert(byte[] digest)
    {
        const int size = 32;
        var points = new List<ArtPointResponse>();
        var orientation = digest[18] % 4;
        var mirrored = digest[19] % 2 == 1;
        for (var index = 0; index < size * size; index++)
        {
            var (x, y) = HilbertPoint(size, index);
            var px = x / (size - 1d) * 430 + 35;
            var py = y / (size - 1d) * 430 + 35;
            if (mirrored) px = 500 - px;

            var (rx, ry) = orientation switch
            {
                1 => (500 - py, px),
                2 => (500 - px, 500 - py),
                3 => (py, 500 - px),
                _ => (px, py)
            };
            points.Add(new ArtPointResponse(rx, ry));
        }
        return new HilbertPatternResponse(points);
    }

    private static (int X, int Y) HilbertPoint(int size, int index)
    {
        var x = 0;
        var y = 0;
        for (var s = 1; s < size; s *= 2)
        {
            var rx = 1 & (index >> 1);
            var ry = 1 & (index ^ rx);
            if (ry == 0)
            {
                if (rx == 1)
                {
                    x = s - 1 - x;
                    y = s - 1 - y;
                }
                (x, y) = (y, x);
            }
            x += s * rx;
            y += s * ry;
            index >>= 2;
        }
        return (x, y);
    }

    private static double Noise(double x, double y, byte seed)
    {
        var value = Math.Sin(x * 12.9898 + y * 78.233 + seed * 0.017) * 43758.5453;
        return (value - Math.Floor(value)) * 2 - 1;
    }

    private sealed class DeterministicRandom(uint seed)
    {
        private uint _state = seed;

        public double NextDouble()
        {
            _state = unchecked(_state * 1664525 + 1013904223);
            return _state / (double)uint.MaxValue;
        }
    }
}