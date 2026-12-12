import type { ScriptId } from '../content/quick-start.ts';

interface Trial {
  input: string;
  actual: string;
  expected: string;
}

export interface ScriptReport {
  passed: boolean;
  message: string;
  trials: Trial[];
}

function fail(message: string): ScriptReport {
  return { passed: false, message, trials: [] };
}

function compare(trials: Trial[], feedback: string, solvesTask = true): ScriptReport {
  const passed = solvesTask && trials.every((row) => row.actual === row.expected);
  return { passed, trials, message: passed ? '所有样例通过。' : feedback };
}

// Match just the exercise grammar. Never evaluate learner input as JavaScript or C#.
export function checkScript(id: ScriptId, line: string): ScriptReport {
  const text = line.trim();
  if (!text) return fail('写一行再试。可以从「提示」开始。');
  if (/[；。“”‘’（），【】＝＜＞]/u.test(text)) return fail('发现中文标点。切到英文输入法，检查引号、括号和分号。');
  if (!/[;}]$/.test(text)) return fail('这条语句需要用英文分号 ; 收尾。');
  switch (id) {
    case 'score': {
      const code = /^(?:double|var)\s+score\s*=\s*(match\s*\.\s*Score|\d+(?:\.\d+)?)\s*;$/.exec(text);
      if (!code) return fail('本题用 double score 或 var score 声明变量。注意 match 的大小写，Score 是属性，后面不用括号。');
      const dynamic = code[1].startsWith('match');
      const trials = [0.96, 0.63, 0.9].map((score) => ({
        input: '匹配 ' + score.toFixed(2),
        actual: dynamic ? score.toFixed(2) : code[1], expected: score.toFixed(2),
      }));
      return compare(trials, '第二张图的分数换了，固定值却没变。读一下当前候选的属性。', dynamic);
    }
    case 'limit': {
      const code = /^if\s*\(\s*score\s*(<=|>=|<|>|==|!=)\s*(\d+(?:\.\d+)?|\.\d+)\s*\)\s*(?:return\s+false\s*;|\{\s*return\s+false\s*;\s*\})$/.exec(text);
      if (!code) return fail('本题只改 if (score …) 的条件。条件成立时执行 return false;，其余情况由下一行放行。');
      const threshold = Number(code[2]);
      if (!Number.isFinite(threshold) || threshold > 1) return fail('分数使用 0 到 1 的小数。90% 写成 0.90。');
      const trials = [0.89, 0.9, 0.91].map((score) => {
        const operators: Record<string, boolean> = {
          '<': score < threshold, '<=': score <= threshold, '>': score > threshold,
          '>=': score >= threshold, '==': score === threshold, '!=': score !== threshold,
        };
        return { input: score.toFixed(2), actual: operators[code[1]] ? '拦截' : '通过', expected: score < 0.9 ? '拦截' : '通过' };
      });
      return compare(trials, threshold !== 0.9
        ? '配方要求下限恰好为 0.90。还要考虑 0.89 和 0.90 之间的小数。'
        : '看中间的边界值。只有低于 0.90 时才提前返回 false。', threshold === 0.9 && code[1] === '<');
    }
    case 'bind': {
      const code = /^roi\s*\.\s*SelectedSpaceName\s*=\s*(productImage\s*\.\s*SelectedSpaceName|"#"|"Product")\s*;$/.exec(text);
      if (!code) return fail('本题给 roi.SelectedSpaceName 赋值。请核对 productImage 和属性名的拼写。');
      const dynamic = code[1].startsWith('productImage');
      return compare(['Product', 'CellB'].map((space) => ({
        input: '当前 ' + space, actual: dynamic ? space : code[1].slice(1, -1), expected: space,
      })), '固定写 # 会留在像素空间。写死 Product 也无法适应改名。请读取本轮输出图的所选空间。', dynamic);
    }
    case 'contrast': {
      const code = /^caliper\s*\.\s*RunParams\s*\.\s*ContrastThreshold\s*=\s*(threshold|\d+(?:\.\d+)?)\s*;$/.exec(text);
      if (!code) return fail('请保留 caliper.RunParams.ContrastThreshold，右边应为数值或本题提供的 double 变量。');
      const dynamic = code[1] === 'threshold';
      return compare(['20', '45'].map((value) => ({
        input: '配方 ' + value, actual: dynamic ? value : code[1], expected: value,
      })), '换配方后参数仍是固定值。直接把本轮读取的变量写进去。', dynamic);
    }
    case 'clear': {
      const code = /^block\s*\.\s*Outputs\s*\[\s*"HasCandidate"\s*\]\s*\.\s*Value\s*=\s*(true|false)\s*;$/.exec(text);
      if (!code) return fail('请核对端子集合 Outputs、端子名 "HasCandidate" 以及 Value。右侧要用布尔值。');
      return compare(['true', 'false'].map((before) => ({
        input: '上轮 ' + before, actual: code[1], expected: 'false',
      })), '刚开始还没有本帧结果，不能提前宣布找到候选。');
    }
  }
}
