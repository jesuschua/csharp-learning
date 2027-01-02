namespace CsharpAPIs.Tests;

public class IsPrimeTests
{
    [TestCase(0, false)]
    [TestCase(1, false)]
    [TestCase(2, true)]
    [TestCase(9, false)]
    [TestCase(13, true)]
    [TestCase(17, true)]
    public void Checker_returns_whether_number_is_prime(long number, bool expected)
    {
        var result = IsPrime.Checker(number);

        Assert.That(result.IsPrime, Is.EqualTo(expected));
    }
}

public class TextArtGeneratorTests
{
    [Test]
    public void Generate_is_repeatable()
    {
        var first = TextArtGenerator.Generate("  MORNING   in Kyoto  ");
        var second = TextArtGenerator.Generate("morning in kyoto");

        Assert.That(first.Seed, Is.EqualTo(second.Seed));
        Assert.That(first.NormalizedText, Is.EqualTo(second.NormalizedText));
        Assert.That(first.Flow.Paths.Count, Is.EqualTo(second.Flow.Paths.Count));
        Assert.That(first.Flow.Paths[0].Color, Is.EqualTo(second.Flow.Paths[0].Color));
        Assert.That(first.Flow.Paths[0].Points.Count, Is.EqualTo(second.Flow.Paths[0].Points.Count));
    }

    [Test]
    public void Generate_contains_four_patterns()
    {
        var art = TextArtGenerator.Generate("quiet revolution");

        Assert.That(art.Flow.Paths, Has.Count.GreaterThan(0));
        Assert.That(art.Voronoi.Circles, Has.Count.GreaterThan(0));
        Assert.That(art.Branching.Lines, Has.Count.GreaterThan(0));
        Assert.That(art.Hilbert.Points, Has.Count.EqualTo(1024));
    }

    [Test]
    public void Generate_uses_text_dependent_palettes_and_geometry()
    {
        var first = TextArtGenerator.Generate("morning in Kyoto");
        var second = TextArtGenerator.Generate("jazz in the rain");

        Assert.That(first.Seed, Is.Not.EqualTo(second.Seed));
        Assert.That(first.Palette, Is.Not.EqualTo(second.Palette));
    }
}

public class FourierAnalysisTests
{
    [Test]
    public void Analyze_returns_resampled_points_and_coefficients()
    {
        var points = Enumerable.Range(0, 16)
            .Select(index => new FourierPointResponse(index, index % 2))
            .ToList();

        var result = FourierAnalysis.Analyze(points);

        Assert.That(result.ResampledPoints, Has.Count.EqualTo(128));
        Assert.That(result.Coefficients, Has.Count.EqualTo(256));
        Assert.That(result.Likenesses, Has.Count.EqualTo(256));
        Assert.That(result.Coefficients.Sum(coefficient => coefficient.Amplitude),
            Is.GreaterThan(0));
    }

    [Test]
    public void Analyze_is_repeatable()
    {
        var points = Enumerable.Range(0, 20)
            .Select(index => new FourierPointResponse(
                100 + 20 * Math.Cos(index * Math.PI / 10),
                100 + 20 * Math.Sin(index * Math.PI / 10)))
            .ToList();

        var first = FourierAnalysis.Analyze(points);
        var second = FourierAnalysis.Analyze(points);

        Assert.That(first.ResampledPoints, Is.EqualTo(second.ResampledPoints));
        Assert.That(first.Coefficients, Is.EqualTo(second.Coefficients));
        Assert.That(first.Likenesses, Is.EqualTo(second.Likenesses));
    }
}

public class PrimeFactorizationTests
{
    [TestCase(72, "2^3 × 3^2")]
    [TestCase(13, "13")]
    [TestCase(97, "97")]
    [TestCase(360, "2^3 × 3^2 × 5")]
    public void Explore_returns_grouped_factorization(long number, string expected)
    {
        var result = PrimeFactorization.Explore(number);
        var actual = string.Join(" × ", result.Groups.Select(group =>
            group.Exponent == 1
                ? group.Prime.ToString()
                : $"{group.Prime}^{group.Exponent}"));

        Assert.That(actual, Is.EqualTo(expected));
    }

    [Test]
    public void Explore_builds_a_tree_for_composite_numbers()
    {
        var result = PrimeFactorization.Explore(72);

        Assert.That(result.Tree.Value, Is.EqualTo(72));
        Assert.That(result.Tree.Left, Is.Not.Null);
        Assert.That(result.Tree.Right, Is.Not.Null);
        Assert.That(result.Tree.Left!.Value, Is.EqualTo(2));
    }

    [TestCase(72, 5)]
    [TestCase(1024, 10)]
    [TestCase(13, 1)]
    public void Explore_returns_the_ordered_factor_sequence(long number, int expectedCount)
    {
        var result = PrimeFactorization.Explore(number);

        Assert.That(result.Factors, Has.Count.EqualTo(expectedCount));
        Assert.That(result.Factors.Aggregate(1L, (product, factor) => product * factor), Is.EqualTo(number));
    }

    [Test]
    public void Explore_returns_a_scaled_prime_axis()
    {
        var result = PrimeFactorization.Explore(72);

        Assert.That(result.PrimeAxis, Does.Contain(2));
        Assert.That(result.PrimeAxis, Does.Contain(3));
        Assert.That(result.PrimeAxis, Has.Count.LessThan(20));
    }
}