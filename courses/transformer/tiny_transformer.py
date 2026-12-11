"""一个可以在 CPU 上逐字生成文本的 decoder-only Transformer。运行前安装 torch。"""
import math

import torch
from torch import nn


# region embedding
class InputEmbedding(nn.Module):
    def __init__(self, vocab, width, context):
        super().__init__()
        self.token = nn.Embedding(vocab, width)
        self.position = nn.Embedding(context, width)

    def forward(self, ids):
        positions = torch.arange(ids.size(1), device=ids.device)
        token_vectors = self.token(ids)
        position_vectors = self.position(positions)
        return token_vectors + position_vectors


def sinusoidal_encoding(positions, width=8):
    """经典位置编码的独立对照示例，positions 为一维张量。"""
    assert width > 0 and width % 2 == 0
    pairs = torch.arange(0, width, 2, device=positions.device)
    angles = positions[:, None] / (10000 ** (pairs / width))
    return torch.stack((angles.sin(), angles.cos()), dim=-1).flatten(1)
# endregion


# region heads
def project_qkv(x, projection, heads):
    """projection 是 nn.Linear(width, 3 * width)，Q、K、V 各占 width 列。"""
    batch, length, width = x.shape
    depth = width // heads

    def split_heads(t):
        return t.reshape(batch, length, heads, depth).transpose(1, 2)

    q, k, v = map(split_heads, projection(x).chunk(3, dim=-1))
    return q, k, v
# endregion


# region attention
class MultiHeadAttention(nn.Module):
    def __init__(self, width, heads):
        super().__init__()
        assert width % heads == 0
        self.heads = heads
        self.qkv = nn.Linear(width, 3 * width)
        self.out = nn.Linear(width, width)

    def forward(self, x):
        batch, length, width = x.shape
        q, k, v = project_qkv(x, self.qkv, self.heads)
        depth = q.size(-1)
        dots = q @ k.transpose(-2, -1)
        scores = dots / math.sqrt(depth)
        allowed = torch.ones(length, length, device=x.device).tril().bool()
        masked_scores = scores.masked_fill(~allowed, -torch.inf)
        weights = masked_scores.softmax(dim=-1)
        output = weights @ v
        merged = output.transpose(1, 2).reshape(batch, length, width)
        return self.out(merged), weights
# endregion


# region layernorm
def ffn_input(residual, norm2):
    normalized = norm2(residual)
    return normalized


def layer_norm_expanded(x, norm2):
    """展开 nn.LayerNorm 在最后一个特征维度上的计算。"""
    gamma, beta, eps = norm2.weight, norm2.bias, norm2.eps
    mean = x.mean(dim=-1, keepdim=True)
    centered = x - mean
    var = x.var(dim=-1, unbiased=False, keepdim=True)
    normalized = centered / torch.sqrt(var + eps)
    output = gamma * normalized + beta
    return output
# endregion


# region ffn
class PositionwiseFFN(nn.Sequential):
    def __init__(self, width):
        super().__init__(
            nn.Linear(width, 4 * width),
            nn.GELU(),
            nn.Linear(4 * width, width),
        )

    def forward(self, x):
        expand, activate, project = self
        z1 = expand(x)
        h = activate(z1)
        z2 = project(h)
        return z2


def finish_block(residual, norm2, ffn):
    x = ffn_input(residual, norm2)
    delta = ffn(x)
    return residual + delta
# endregion


# region block
class DecoderBlock(nn.Module):
    def __init__(self, width, heads):
        super().__init__()
        self.norm1 = nn.LayerNorm(width)
        self.attention = MultiHeadAttention(width, heads)
        self.norm2 = nn.LayerNorm(width)
        self.ffn = PositionwiseFFN(width)

    def forward(self, x):
        update, weights = self.attention(self.norm1(x))
        x = x + update
        return finish_block(x, self.norm2, self.ffn), weights
# endregion


# region logits
class TinyTransformer(nn.Module):
    def __init__(self, vocab=8, width=8, heads=2, context=4):
        super().__init__()
        self.embed = InputEmbedding(vocab, width, context)
        self.block = DecoderBlock(width, heads)
        self.norm = nn.LayerNorm(width)
        self.readout = nn.Linear(width, vocab)

    def forward(self, ids):
        hidden, weights = self.block(self.embed(ids))
        h = self.norm(hidden)
        logits = self.readout(h)
        return logits, weights

    def position_probabilities(self, ids):
        logits, _ = self(ids)
        return torch.softmax(logits, dim=-1)

    def candidate_logit(self, h, position, token_id):
        w = self.readout.weight[token_id]
        return h[:, position] @ w + self.readout.bias[token_id]

    @torch.no_grad()
    def generate_one(self, ids):
        context = ids[:, -self.embed.position.num_embeddings:]
        logits, _ = self(context)
        next_logits = logits[:, -1, :]
        probs = torch.softmax(next_logits, dim=-1)
        next_token = torch.argmax(probs, dim=-1, keepdim=True)
        return torch.cat((ids, next_token), dim=1)


if __name__ == "__main__":
    torch.manual_seed(7)
    model = TinyTransformer().eval()
    vocab = ["<pad>", "猫", "爱", "吃", "鱼", "。", "狗", "<unk>"]
    ids = torch.tensor([[vocab.index(char) for char in "猫爱吃"]])
    for _ in range(4):
        ids = model.generate_one(ids)
        print(" ".join(vocab[i] for i in ids[0].tolist()))
# endregion
