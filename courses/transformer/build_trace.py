"""Regenerate the numeric teaching frames with the model shipped in this lesson."""
import json
from pathlib import Path

import torch

from multi_head_attention import MultiHeadAttention
from tiny_transformer import TinyTransformer, ffn_input, layer_norm_expanded, sinusoidal_encoding

ROOT = Path(__file__).parent
WORDS = list("猫爱吃鱼")
VOCAB = ["<pad>", *WORDS, "。", "狗", "<unk>"]
FEATURES = [f"d{i}" for i in range(8)]
HEAD_FEATURES = FEATURES[:4]


def frame(label, title, line, rows, columns, data, description, detail=None):
    values = data.detach().tolist()
    assert len(rows) == len(values) and all(len(v) == len(columns) for v in values)
    return {
        "label": label, "title": title, "line": line, "rows": rows,
        "columns": columns, "values": [
            [round(n, 5) if n != float("-inf") else None for n in row]
            for row in values
        ],
        "description": description,
        **({"details": [[detail(i, j) for j in range(len(columns))] for i in range(len(rows))]}
           if detail else {}),
    }


def number(t):
    return f"{t.item():.3f}"


@torch.no_grad()
def multi_head_walk(x, reference):
    """Use the same learned projections as the decoder, with the lesson's unrestricted attention."""
    demo = MultiHeadAttention(x.size(-1), reference.heads)
    for layer, w, b in zip(
        (demo.W_q, demo.W_k, demo.W_v),
        reference.qkv.weight.chunk(3),
        reference.qkv.bias.chunk(3),
    ):
        layer.weight.copy_(w)
        layer.bias.copy_(b)
    demo.W_o.load_state_dict(reference.out.state_dict())
    output, weights = demo(x.unsqueeze(0))
    q, k, v = (
        layer(x).view(len(x), demo.num_heads, demo.d_k).transpose(0, 1)
        for layer in (demo.W_q, demo.W_k, demo.W_v)
    )
    scores = (q @ k.transpose(-2, -1)) / demo.d_k**0.5
    torch.testing.assert_close(scores.softmax(-1), weights[0])
    mixed = weights[0] @ v
    merged = mixed.transpose(0, 1).contiguous().view_as(x)
    torch.testing.assert_close(demo.W_o(merged), output[0])
    tensors = dict(x=x, Q=q, K=k, V=v, scores=scores, attn_weights=weights[0],
                   attn_output=mixed, merged=merged, output=output[0])
    # The course API also exposes one representative matrix per animation frame.
    views = [x, x, demo.W_q(x), q[0], scores[0], weights[0, 0], mixed[0],
             mixed[0], merged, output[0], output[0]]
    frames = [
        {"rows": WORDS, "columns": WORDS if i in (4, 5) else FEATURES[:m.size(1)],
         "values": m.tolist()}
        for i, m in enumerate(views)
    ]
    return {name: tensor.tolist() for name, tensor in tensors.items()}, frames


def embedding_frames(token, pos):
    frames = []
    for label, title, anchor, vectors, caption in [
        ("查词向量", "查出四个 token 的词向量", "token_vectors =", token,
         "先读第一行：「猫」的 ID 为 1，查词表第 1 行得到八个特征。"),
        ("查位置向量", "读取位置 0 到 3 的向量", "position_vectors =", pos,
         "位置从 0 开始计数。「猫」在第一个位置，取位置表第 0 行。"),
        ("逐维相加", "把两张表取出的向量逐维相加", "return token_vectors", token + pos,
         f"第一维：{number(token[0,0])} + {number(pos[0,0])} ≈ {number(token[0,0]+pos[0,0])}。其余七维各自相加，输出仍是八维。"),
    ]:
        item = frame(label, title, anchor, WORDS, FEATURES, vectors, caption)
        item["lookup"] = {
            "position": 0,
            "tokenPreview": token[:, :2].detach().tolist(),
            "positionPreview": pos[:, :2].detach().tolist(),
            "showPosition": label != "查词向量",
        }
        frames.append(item)
    reference = sinusoidal_encoding(torch.arange(2))
    item = frame("正弦编码", "经典 Transformer 的固定位置编码", "angles =",
                 ["p = 0", "p = 1"], FEATURES, reference,
                 "取 d = 8。d₀、d₁ 的角度是 p，d₂、d₃ 的角度是 p/10。四条曲线共用位置轴，实线为正弦，虚线为余弦。")
    grid = torch.linspace(0, 12, 121)
    item["curves"] = sinusoidal_encoding(grid)[:, :4].tolist()
    frames.append(item)
    return frames


def main():
    torch.manual_seed(7)
    model = TinyTransformer()
    sequence = torch.tensor([[1, 2, 3, 4, 5]])
    ids, targets = sequence[:, :-1], sequence[:, 1:]
    positions = torch.arange(4)
    token = model.embed.token(ids)[0]
    pos = model.embed.position(positions)
    x = token + pos
    norm = model.block.norm1(x)
    attention = model.block.attention
    walk, head_frames = multi_head_walk(norm, attention)
    qs, ks, vs = attention.qkv(norm).chunk(3, dim=-1)
    q, k, v = (m[:, :4] for m in (qs, ks, vs))
    dots = q @ k.T
    scores = dots / 2
    allowed = torch.ones_like(scores, dtype=torch.bool).tril()
    additive_mask = torch.zeros_like(scores).masked_fill(~allowed, -torch.inf)
    masked = scores + additive_mask
    weights = masked.softmax(dim=-1)
    output = weights @ v
    attn, _ = attention(norm.unsqueeze(0))
    residual = x + attn[0]
    norm2 = model.block.norm2
    x_ffn = ffn_input(residual, norm2)
    torch.testing.assert_close(layer_norm_expanded(residual, norm2), x_ffn)
    mean = residual.mean(-1, keepdim=True)
    centered = residual - mean
    normalized = centered / (residual.var(-1, keepdim=True, unbiased=False) + norm2.eps).sqrt()
    first, activation, second = model.block.ffn
    z1 = first(x_ffn)
    h = activation(z1)
    ffn = second(h)
    torch.testing.assert_close(model.block.ffn(x_ffn), ffn)
    # Capture the parameters and tensors from this forward pass.
    ffn_data = {name: value.detach().tolist() for name, value in {
        "residual": residual, "x": x_ffn, "w1": first.weight.T, "b1": first.bias,
        "w2": second.weight.T, "b2": second.bias, "z1": z1, "h": h, "z2": ffn,
    }.items()}
    assert isinstance(activation, torch.nn.GELU) and activation.approximate == "none"
    ffn_data["activation"] = type(activation).__name__
    ffn_data["norm2"] = {"eps": norm2.eps, "gamma": norm2.weight.detach().tolist(),
                         "beta": norm2.bias.detach().tolist()}
    hidden = residual + ffn
    final_norm = model.norm(hidden)
    logits, reference_weights = model(ids)
    torch.testing.assert_close(weights, reference_weights[0, 0])
    torch.testing.assert_close(model.readout(final_norm), logits[0])
    torch.testing.assert_close(model.position_probabilities(ids), logits.softmax(-1))
    fish = VOCAB.index("鱼")
    torch.testing.assert_close(model.candidate_logit(final_norm.unsqueeze(0), 2, fish), logits[:, 2, fish])

    def linear(layer):
        return {"weight": layer.weight.T.tolist(), "bias": layer.bias.tolist()}

    def norm_params(layer):
        return {"gamma": layer.weight.tolist(), "beta": layer.bias.tolist(), "eps": layer.eps}

    decoder = {
        "vocab": VOCAB, "ids": ids[0].tolist(), "targets": targets[0].tolist(),
        "token": model.embed.token.weight.tolist(), "position": model.embed.position.weight.tolist(),
        "norm1": norm_params(model.block.norm1), "qkv": linear(attention.qkv),
        "heads": attention.heads, "attnOut": linear(attention.out),
        "norm": norm_params(model.norm), "readout": linear(model.readout),
    }
    dots_detail = lambda i,j: " + ".join(f"({number(q[i,d])} × {number(k[j,d])})" for d in range(4)) + f" = {number(dots[i,j])}"
    records = {
        "embedding": embedding_frames(token, pos),
        "heads": head_frames,
        "attention": [
            frame("可见范围", "为什么需要因果注意力", "q, k, v = project_qkv", WORDS, WORDS, allowed,
                  "从某个 Query 出发，比较普通自注意力和因果注意力能看到哪些位置。"),
            frame("构建掩码", "构建因果掩码矩阵", "allowed = torch.ones", WORDS, WORDS, additive_mask,
                  "每行表示一个 Query 的可见范围。"),
            frame("点积与缩放", "计算与缩放注意力分数", "dots = q @", WORDS, WORDS, dots,
                  "同一行 Query 依次与四个 Key 做点积，再除以头维度的平方根。", dots_detail),
            frame("应用掩码", "应用因果掩码", "masked_scores = scores.masked_fill", WORDS, WORDS, masked,
                  "未来位置的分数变为负无穷。"),
            frame("归一化", "Softmax 与权重归一化", "weights = masked_scores.softmax", WORDS, WORDS, weights,
                  "沿每一行做 Softmax。"),
            frame("矩阵乘法", "注意力矩阵与 Value 矩阵相乘", "output = weights @ v", WORDS, HEAD_FEATURES, output,
                  "每个输出分量是 A 的一行与 V 的一列的点积。"),
        ],
        "block": [
            {**frame("", "", "", WORDS, FEATURES, matrix, ""), "values": matrix.detach().tolist()}
            for matrix in (x, attn[0], residual, residual, residual)
        ],
        "ffnData": ffn_data,
        "layernorm": [
            frame("", "", "", WORDS, FEATURES, matrix, "")
            for matrix in (residual, centered, centered.square(), normalized, x_ffn, x_ffn)
        ],
        "ffn": [
            frame("", "", "", WORDS, [f"d{i+1}" for i in range(matrix.size(1))], matrix, "")
            for matrix in (residual, x_ffn, z1, h, ffn, ffn, hidden)
        ],
        "decoder": decoder,
        "logits": [
            frame("", "", "", WORDS, columns, matrix, "")
            for columns, matrix in (
                (FEATURES, final_norm), (VOCAB, logits[0]), (VOCAB, logits[0]),
                (VOCAB, logits[0].softmax(-1)), (VOCAB, logits[0].softmax(-1)),
                (VOCAB, logits[0]), (FEATURES, hidden),
            )
        ],
        "multiHead": walk,
    }
    (ROOT/"trace.json").write_text(json.dumps(records, ensure_ascii=False, indent=2, allow_nan=False)+"\n")


if __name__ == "__main__":
    main()
