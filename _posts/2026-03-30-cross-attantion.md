---
layout: post
mathjax: true
title: "Cross-Attention 与注意力热力图"
date: 2026-03-30
description: "拆开 Q/K/V、softmax、图像 patch 和位置编码，说明注意力热力图到底是怎么算出来、怎么画回原图的。"
categories: [技术]
tags: [Transformer, 注意力机制, 深度学习]
---

> 注意力权重是 $\operatorname{softmax}(QK^\top/\sqrt{d_k})$ 的结果；热力图就是把权重矩阵压缩掉 Key 维度和 head 维度，再 reshape 回图像网格。

## 一、Q、K、V 分别是什么

输入序列经过三个线性投影，得到：

$$
Q=XW_Q,\qquad K=XW_K,\qquad V=XW_V.
$$

- **Query**：当前位置想找什么；
- **Key**：每个位置能提供什么；
- **Value**：每个位置实际携带的内容。

在 cross-attention 里，Q 来自一个序列，K 和 V 来自另一个序列：

- 图像-文本：Q 来自图像 patch，K/V 来自文本 token；
- 图像-图像：Q 来自图像 A，K/V 来自图像 B。

## 二、注意力权重

标准公式：

$$
\operatorname{Attention}(Q,K,V)
=
\operatorname{softmax}\left(\frac{QK^\top}{\sqrt{d_k}}\right)V.
$$

其中

$$
A=\operatorname{softmax}\left(\frac{QK^\top}{\sqrt{d_k}}\right)
$$

是注意力权重矩阵。

- $QK^\top$：每个 Query 和每个 Key 的相似度；
- $\sqrt{d_k}$：缩放，防止点积过大导致 softmax 饱和、梯度过小；
- softmax：沿 Key 维度归一化，使每个 Query 对所有 Key 的权重和为 1；
- 再乘 $V$：按权重聚合 Value。

**热力图通常只画 $A$，不乘 $V$。** 因为 $A$ 表示“每个 Query 关注哪些 Key”，乘上 $V$ 之后已经混入了内容，不再只是注意力分布。

## 三、Softmax 的作用

$QK^\top$ 得到的是原始相似度分数，不是合法权重：

- 分数可正可负，大小没有统一范围；
- 不同 Query 的分数尺度可能不同。

Softmax 做两件事：

1. 把每个 Query 的分数转成非负、和为 1 的权重；
2. 放大高分、压低低分，让注意力集中。

没有 softmax，后续的加权求和就不是“按比例分配注意力”，而只是随便加权。

## 四、图像怎么变成序列

图像不能直接摊平所有像素，通常先切成 patch：

1. 把 $H\times W$ 的图像切成 $P\times P$ 的 patch；
2. 每个 patch 内的像素摊平，经过线性映射，变成一个向量；
3. 所有 patch 向量排成一维序列，长度 $N=(H/P)\times(W/P)$。

这和文本的词嵌入是同一类操作：把一个小块映射成固定维度的向量。

### 位置编码

只切 patch、排成序列，会丢失二维空间位置。解决办法是给每个 patch 加位置编码：

$$
\tilde x_i=x_i+p_i,
$$

其中 $p_i$ 是可学习或固定的位置向量。这样 Transformer 虽然处理的是一维序列，但仍然知道每个 patch 原来在图像的哪个位置。

## 五、热力图的形状

### 5.1 图像-文本

- Q：图像 patch，长度 $N$；
- K/V：文本 token，长度 $M$；
- $QK^\top$：$N\times M$。

第 $i$ 行第 $j$ 列表示：第 $i$ 个图像 patch 对第 $j$ 个文本 token 的注意力。

### 5.2 图像-图像

- Q：图像 A 的 patch，长度 $N$；
- K/V：图像 B 的 patch，长度 $M$；
- $QK^\top$：$N\times M$。

第 $i$ 行表示：图像 A 的第 $i$ 个 patch 在图像 B 的哪些位置找对应。

### 5.3 从矩阵到二维热力图

原始权重可能是四维张量：

$$
(\text{batch},\ \text{num\_heads},\ \text{len}_Q,\ \text{len}_K).
$$

可视化时：

1. 对 Key 维度（$\text{len}_K$）求和或取平均，得到每个 Query 的总注意力；
2. 对 head 维度取平均（或选一个 head）；
3. 得到长度为 $N$ 的向量；
4. 把 $N$ 个值 reshape 回 $H/P\times W/P$ 的网格；
5. 用颜色亮度表示权重大小。

所以热力图和原图位置是对齐的：每个格子对应一个 patch，亮度表示这个 patch 的注意力总权重。

## 六、常见误解

1. **以为 K 被乘了两次**：$QK^\top$ 里的 $K^\top$ 是转置，不是第二个 K；后面乘的是 $V$，不是 K。
2. **以为热力图包含 V**：热力图是权重矩阵，和 V 无关；乘 V 之后是输出，不是注意力分布。
3. **以为 softmax 是可选步骤**：没有它，权重不是合法分布，注意力无法解释。
4. **以为图像是直接摊平像素**：通常先切 patch，再做线性映射。
5. **以为位置编码可有可无**：没有位置编码，patch 的顺序信息会丢失。
6. **以为热力图是对通道平均**：压缩的是 Key 维度和 head 维度，不是图像通道。

## 七、一句话

> Cross-attention 用 Q 和 K 算相似度，softmax 归一化成权重，再乘 V 聚合内容；热力图只画归一化后的权重，把 Key 维度和 head 维度压掉，reshape 回图像网格，就得到每个位置被关注的程度。
