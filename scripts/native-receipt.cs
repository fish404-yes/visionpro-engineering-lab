// 纯 C# 接收端练习。只有块状态、输出、请求号和坐标全部有效才接收一次。
var vectors = new (string Label, int Waiting, int ResultId, bool Accepted, bool Valid,
                   double X, double Y, bool Expected)[]
{
    ("正常", 101, 101, true, true, 318, 148, true),
    ("合法零坐标", 101, 101, true, true, 0, 0, true),
    ("未等待", 0, 0, true, true, 318, 148, false),
    ("已禁用", 102, 0, false, false, double.NaN, double.NaN, false),
    ("块警告", 103, 103, false, true, 318, 148, false),
    ("有效位关闭", 103, 103, true, false, 318, 148, false),
    ("晚到", 104, 103, true, true, 318, 148, false),
    ("无效 X", 105, 105, true, true, double.NaN, 148, false),
    ("无效 Y", 106, 106, true, true, 318, double.PositiveInfinity, false),
};
int passed = 0;
foreach (var row in vectors)
{
    bool receive = CaliperReceipt.CanConsume(row.Waiting, row.ResultId, row.Accepted, row.Valid, row.X, row.Y);
    if (receive == row.Expected) passed++;
    Console.WriteLine($"{row.Label}  接收 {receive}  期望 {row.Expected}");
}
Console.WriteLine($"{passed}/{vectors.Length}");
return passed == vectors.Length ? 0 : 1;
