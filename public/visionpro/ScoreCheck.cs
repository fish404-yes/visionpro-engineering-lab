// 在 C# 控制台项目中用这个文件替换 Program.cs。
// 下面是模拟分数，练习不依赖 VisionPro。
// 1. 先运行一次。哪一帧低于规定下限，却被旧配方放行了？
// 2. 只改带 TODO 的那一行。有效分数至少 0.90 才能放行。
// 3. 再运行一次，预期通过 6/6 项。试试 <= 会让哪一项出错。
using System;

public static class ScoreCheck
{
    static bool PassesScore(double? sample)
    {
        if (!sample.HasValue) return false;
        double score = sample.Value;
        if (!(score >= 0 && score <= 1)) return false;
        if (score < 0.80) return false; // TODO
        return true;
    }

    public static void Main()
    {
        double?[] samples = { 0.89, 0.90, 0.91, null, double.NaN, 1.10 };
        bool[] expected = { false, true, true, false, false, false };
        int passed = 0;
        for (int i = 0; i < samples.Length; i++)
        {
            bool actual = PassesScore(samples[i]);
            if (actual == expected[i]) passed++;
            Console.WriteLine("Frame {0}  Score {1}  Actual {2}  Expected {3}",
                i + 1, samples[i].HasValue ? samples[i].Value.ToString("F2") : "missing", actual, expected[i]);
        }
        Console.WriteLine("{0}/{1} checks passed", passed, samples.Length);
    }
}
