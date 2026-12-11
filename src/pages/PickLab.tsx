import { ArrowUpRight, Crosshair, Workflow } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CodeViewer } from '../components/CodeViewer';
import { TechText } from '../components/Format';
import { MathBlock } from '../components/MathBlock';
import { PickWorkbench } from '../components/PickWorkbench';
import { SourceList } from '../components/SourceList';
import { StepDiagram } from '../components/StepDiagram';
import { pickCode, pickSteps } from '../content/single-pick';

export default function PickLab() {
  return (
    <div className="page lab-page">
      <header className="page-heading lab-heading">
        <div>
          <div className="label-pill"><Crosshair size={14} /> 实战项目 01</div>
          <h1>单点抓取定位</h1>
          <p>移动工件、旋转抓取偏置，再观察从图像像素到机器人 Base 的变化。</p>
        </div>
        <span className="simulation-tag"><span /> 浏览器模拟</span>
      </header>
      <Link className="text-link" to="/lessons/09">学习第 09 课 <ArrowUpRight size={15} /></Link>
      <PickWorkbench />

      <article className="lab-tutorial">
        <section className="lesson-section">
          <h2>需求与工具选型</h2>
          <p>固定相机在同一测量平面内拍摄工件，用一个具有方向特征的模板输出定位原点、角度和分数。抓取中心与模板原点有固定偏置。视觉在当前工位请求内给出平面 Base 候选，控制端再核对独立的运动条件。</p>
          <dl className="pitfall-list">
            <div><dt>CogPMAlignTool · 输出姿态</dt><dd><TechText text="取本轮有效匹配。[[GetPose()]] 从模板空间映射到运行输入图的所选空间。标定前先确认该空间及单位，并区分模板原点与抓取点。" /></dd></div>
            <div><dt>Calibration · 建立映射</dt><dd>现场使用站点标定关系映射到机器人 Base，并用独立点验证残差。重复测量若用产品坐标系，可在定位之后增加 Fixture。</dd></div>
          </dl>
          <StepDiagram title="固定相机单点抓取流程" steps={pickSteps} />
          <a className="text-link standalone-flow" href={import.meta.env.BASE_URL + 'diagrams/single-pick-flow.html'} target="_blank" rel="noreferrer">
            <Workflow size={16} /> 打开工位流程图 <ArrowUpRight size={15} />
          </a>
        </section>
        <section className="lesson-section">
          <h2>数学原理与坐标方向</h2>
          <p>示教姿态角设为 0°。将示教抓取点减去示教模板原点，得到局部向量 d。当前模板原点为 m，图像横向 u 向右，纵向 v 向下，因此图中正角顺时针。</p>
          <MathBlock expression={String.raw`p_{uv}=m+R(\theta)d,\quad R(\theta)=\begin{bmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{bmatrix}`} />
          <p>本实验采用等比例、无透视的平面映射。图像 (320, 240) px 对应 Base (500, 200) mm，比例 s 以 mm/px 计。这里 Base Y 与像素 v 方向相反，因此 Base 偏航角为 −θ，再归一化到 [−180°, 180°)。</p>
          <MathBlock expression={String.raw`X=500+s(u_p-320),\qquad Y=200-s(v_p-240)`} />
          <div className="notice"><p>60° 试验可看到角度越界。把示教点挪动但保持局部偏置固定，当前抓取候选保持相同，相对示教差量会随示教点变化。</p></div>
        </section>
        <section className="lesson-section"><h2>C# 数学案例</h2><CodeViewer example={pickCode} /></section>
        <section className="lesson-section">
          <h2>现场调试与验收</h2>
          <ol className="process-list">
            <li><div><h3>坐标与标定核对</h3><p>检查 Base、工具 TCP、单位、角度正方向、模板原点和标定版本。用标定区域内的独立校验点分别移动 X、Y 和旋转，记录残差与重复性。</p></div></li>
            <li><div><h3>按节拍复现故障</h3><p>按成功帧 → 低分或漏匹配 → 旧帧 → 恢复的顺序验证。按请求号关联图像和结果，失败轮清坐标有效标志，禁止 PLC 或机器人复用上一轮位置。</p></div></li>
            <li><div><h3>确认工站运动限值</h3><p>此实验的 Base X 为 470–530 mm，Y 为 175–225 mm，偏航 ±45°，分数至少 0.75。现场按工艺和控制器设定实际安全区、Z 高度、接近和退出路径，核对姿态、权限和安全互锁。</p></div></li>
            <li><div><h3>按工艺验收与归档</h3><p>按现场授权流程在安全条件下低速空跑。按工艺公差验收偏差和重复性，记录版本、基准、样本与极限位测试。验证越界、超时、握手失败均不会触发运动。</p></div></li>
          </ol>
        </section>
        <section className="lesson-section"><h2>官方引用</h2><SourceList ids={['pose', 'rotation']} /></section>
      </article>
    </div>
  );
}
