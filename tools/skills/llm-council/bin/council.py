#!/usr/bin/env python3
"""LLM Council 智囊团审议团：三阶段审议（独立意见→匿名互评排名→主席综合）。
成员为不同 Gemini 模型+不同视角角色，全部走已接好的 Gemini 免费档，不绑卡。
用法: council.py "议题" [--context "背景"]
"""
import argparse, concurrent.futures, subprocess, sys

GEMINI = ["python3", "/home/hatch/workspace/custom-connectors/custom.gemini/bin/gemini.py", "generate"]
MEMBERS = [
    ("经营派", "gemini-3.5-flash", "你从真实餐饮公司经营逻辑出发，重视现金流、成本和可落地性。"),
    ("玩法派", "gemini-3.6-flash", "你从游戏玩法与沉浸感出发，重视玩家动作、后果和新鲜感。"),
    ("风控派", "gemini-2.5-flash", "你从风险与数值平衡出发，专挑漏洞、双计、刷分和失衡。"),
    ("体验派", "gemini-3.1-flash-lite", "你从玩家体验与界面清晰度出发，重视好懂、好看、不劝退。"),
]
CHAIR = "gemini-3.5-flash"

def ask(model, prompt, max_tokens=1200):
    for attempt in range(3):
        r = subprocess.run(GEMINI + [model, prompt, "--max-tokens", str(max_tokens)],
                           capture_output=True, text=True, timeout=300)
        out = (r.stdout or "").strip()
        if r.returncode == 0 and out:
            return out
    return None

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("topic")
    ap.add_argument("--context", default="")
    a = ap.parse_args()
    base = f"议题：{a.topic}\n" + (f"背景：{a.context}\n" if a.context else "")
    print("=== 第一阶段：独立意见 ===")
    def stage1(m):
        name, model, role = m
        return name, ask(model, f"{role}\n{base}请独立给出你的方案或判断，简洁具体，中文，400字以内。")
    with concurrent.futures.ThreadPoolExecutor(4) as ex:
        opinions = [(n, t) for n, t in ex.map(stage1, MEMBERS) if t]
    if len(opinions) < 2:
        print("审议团成员不足（模型高峰不可用），稍后再试。"); sys.exit(1)
    labels = "ABCD"
    anon = {labels[i]: t for i, (n, t) in enumerate(opinions)}
    for i, (n, t) in enumerate(opinions):
        print(f"\n--- {n}（方案{labels[i]}）---\n{t}")
    print("\n=== 第二阶段：匿名互评排名 ===")
    bundle = "\n\n".join(f"方案{k}：\n{v}" for k, v in anon.items())
    def stage2(m):
        name, model, role = m
        return name, ask(model, f"{role}\n{base}以下是匿名方案：\n{bundle}\n请逐个指出优点与漏洞，最后给出排名，格式：FINAL RANKING: 方案X > 方案Y > ... 中文，300字以内。")
    with concurrent.futures.ThreadPoolExecutor(4) as ex:
        reviews = [(n, t) for n, t in ex.map(stage2, MEMBERS) if t]
    for n, t in reviews:
        print(f"\n--- {n}互评 ---\n{t}")
    print("\n=== 第三阶段：主席综合裁决 ===")
    review_bundle = "\n\n".join(f"{n}互评：\n{t}" for n, t in reviews)
    verdict = ask(CHAIR, f"你是审议团主席。{base}匿名方案：\n{bundle}\n\n互评：\n{review_bundle}\n请综合裁决：采纳什么、否决什么及理由、最终推荐方案，中文，500字以内。", 1600)
    print(verdict or "主席模型暂不可用，请看上方意见与互评。")

if __name__ == "__main__":
    main()
