using System.Text;
using System.Text.Json;

// 四电芯汇总。每件读数为上游已经算好的胶高代表值，单位 mm。
// 本题只练数据有效性、循环和汇总，不涉及轮廓重建、整圈验收或设备通讯。
class Program
{
    record Cell(int Id, int Frame, double? Height);

    static string Summarize(int request, Cell[] cells)
    {
        // 先检查数量为 4，编号为 1 到 4 且不重复，帧号等于 request。
        // 高度为空或非有限数时返回 BLOCK。任何无效数据优先于超差。
        // 本题示例规格为 0.8～1.2 mm，含边界。合格返回 OK。
        // 超差时按编号升序返回 NG,2 或 NG,1,4。
        // TODO
        return "TODO";
    }

    static void Main()
    {
        Console.OutputEncoding = new UTF8Encoding(false);
        int passed = 0;
        void Check(string label, string expected, params Cell[] cells)
        {
            var actual = Summarize(101, cells);
            Console.WriteLine($"{label}  实际 [{actual}]  目标 [{expected}]");
            if (actual == expected) passed++;
        }
        var a = new Cell(1, 101, 0.8);
        var b = new Cell(2, 101, 1.2);
        var c = new Cell(3, 101, 1);
        var d = new Cell(4, 101, 1);
        Check("合格与边界", "OK", a, b, c, d);
        Check("第四件过高", "NG,4", a, b, c, d with { Height = 1.21 });
        Check("乱序与多件超差", "NG,1,4", d with { Height = 1.3 }, c, b, a with { Height = 0.79 });
        Check("旧帧", "BLOCK", a, b with { Frame = 100 }, c, d);
        Check("超差后仍要查空值", "BLOCK", a with { Height = 0.5 }, b, c, d with { Height = null });
        Check("编号重复", "BLOCK", a, a, c, d);
        Check("漏件", "BLOCK", a, b, c);
        Check("编号越界", "BLOCK", a, b, c, d with { Id = 5 });
        Check("无效高度", "BLOCK", a, b, c with { Height = double.NaN }, d);
        Check("无穷大", "BLOCK", a, b, c, d with { Height = double.PositiveInfinity });
        Save(passed);
        Console.WriteLine($"{passed}/10");
    }
    // REPORT
}
