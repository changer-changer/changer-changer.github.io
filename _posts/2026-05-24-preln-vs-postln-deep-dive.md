---
layout: post
mathjax: true
title: "Pre-LN 与 Post-LN"
date: 2026-05-24
description: "从残差主路和 Jacobian 连乘出发，对比 Pre-LN 与 Post-LN 的梯度稳定性和层间分工。"
categories: [技术]
tags: [Transformer, 深度学习, 训练]
---

> Pre-LN 把归一化放在子层之前，残差主路保持恒等；Post-LN 把归一化放在残差相加之后。前者梯度稳定但深层贡献被稀释，后者层间分工更明显但梯度要穿过每层的归一化 Jacobian。

## 一、两种结构

设第 $l$ 层的输入是 $x_l$，子层是 $f$（注意力或前馈网络），归一化是 $\operatorname{LN}$。

**Pre-LN：**

$$
x_{l+1}=x_l+f\left(\operatorname{LN}(x_l)\right).
$$

**Post-LN：**

$$
x_{l+1}=\operatorname{LN}\left(x_l+f(x_l)\right).
$$

区别只有一处：归一化是在残差相加之前，还是之后。

## 二、前向传播

### 2.1 Pre-LN

展开两层：

$$
x_1=x_0+f(\operatorname{LN}(x_0)),
$$

$$
x_2=x_1+f(\operatorname{LN}(x_1))
=x_0+f(\operatorname{LN}(x_0))+f(\operatorname{LN}(x_1)).
$$

$x_0$ 直接出现在 $x_2$ 里，没有经过任何变换。残差主路是恒等映射。

层数越多，输出是越来越多项的和，范数大致随层数增长。

### 2.2 Post-LN

$$
x_1=\operatorname{LN}(x_0+f(x_0)),
$$

$$
x_2=\operatorname{LN}(x_1+f(x_1)).
$$

每一层的输出都要经过一次归一化，范数被压回大致固定的尺度。

## 三、反向传播

### 3.1 Pre-LN

对 $x_0$ 求导：

$$
\frac{\partial x_2}{\partial x_0}
=
\frac{\partial x_2}{\partial x_1}
\frac{\partial x_1}{\partial x_0}.
$$

每层的局部 Jacobian：

$$
\frac{\partial x_{l+1}}{\partial x_l}=I+A_l,
$$

其中

$$
A_l=\frac{\partial f(\operatorname{LN}(x_l))}{\partial x_l}.
$$

展开：

$$
(I+A_1)(I+A_0)
=
I+A_0+A_1+A_1A_0.
$$

乘以损失梯度 $g=\partial L/\partial x_2$：

$$
\frac{\partial L}{\partial x_0}
=
g+gA_0+gA_1+gA_1A_0.
$$

第一项 $g$ 通过单位矩阵直接回到 $x_0$，不经过中间层。后面几项是修正项。

所以 Pre-LN 的梯度传播里有一条“恒等通道”，不会因为层数多就连乘到爆炸或消失。

### 3.2 Post-LN

$$
\frac{\partial x_{l+1}}{\partial x_l}
=
J_{\operatorname{LN}}\left(I+W_l\right),
$$

其中 $J_{\operatorname{LN}}$ 是归一化的 Jacobian，$W_l=\partial f(x_l)/\partial x_l$。

反向传播是这些矩阵的连乘：

$$
\frac{\partial L}{\partial x_0}
=
g\prod_{l=0}^{L-1}J_{\operatorname{LN}}\left(I+W_l\right).
$$

这里没有单独的 $I$ 项保底。每个因子都可能是放大或缩小，层数一多，连乘结果容易爆炸或消失。

这也是 Post-LN 训练深层网络时需要 warmup、较小学习率等原因之一。

## 四、LayerNorm 的 Jacobian

LayerNorm 对输入 $x\in\mathbb R^d$ 做

$$
y_i=\frac{x_i-\mu}{\sigma},
$$

其中

$$
\mu=\frac1d\sum_i x_i,\qquad
\sigma=\sqrt{\frac1d\sum_i(x_i-\mu)^2}.
$$

它的 Jacobian 是

$$
J_{\operatorname{LN}}
=
\frac1\sigma
\left(
I-\frac1d\mathbf 1\mathbf 1^\top-\frac1d yy^\top
\right).
$$

三个方向：

- $\mathbf 1$（全 1 方向）：特征值 0。整体加一个常数，LayerNorm 不变。
- $y$（归一化输出方向）：特征值 0。整体缩放，LayerNorm 也不变。
- 与这两个方向都正交的方向：特征值约为 $1/\sigma$，信息保留。

所以 LayerNorm 的 Jacobian 是一个投影：它把 $d$ 维空间投影到 $d-2$ 维，去掉均值和尺度两个自由度，保留相对比例。

## 五、Representation Dilution

Pre-LN 的输出是

$$
x_L=x_0+\sum_{l=0}^{L-1}f_l(\operatorname{LN}(x_l)).
$$

假设每层贡献的范数大致相同，都是 $C$。那么总输出量级约为 $L\cdot C$，第 $l$ 层贡献的相对占比约为

$$
\frac{C}{L\cdot C}=\frac1L.
$$

绝对贡献没有随层数递减，但相对占比被前面的项稀释了。层数越深，单个深层对最终表示的相对影响越小。

梯度也有类似现象。Pre-LN 第 $l$ 层收到的主信号大致都是同一个 $g$，层与层之间的差异主要体现在较小的修正项上。这会让不同层学到相似的东西，深层难以形成和浅层明显不同的分工。

## 六、Post-LN 的分工

Post-LN 是复合函数：

$$
x_L=f_{L-1}(f_{L-2}(\cdots f_0(x_0))).
$$

反向传播时，损失梯度要穿过后面所有层的 Jacobian，才能到达前面的层。每一层收到的梯度，都是被后面层变换过的版本。

结果是：

- 浅层收到的是经过很多层加工后的粗粒度信号；
- 深层收到的是更接近原始损失的细粒度信号。

这在理论上有利于层间分工：浅层做粗特征，深层做精细调整。

代价是连乘带来的数值不稳定。实际训练里需要靠初始化、warmup、残差缩放、归一化位置等手段控制。

## 七、残差注意力

Pre-LN 的深层有两个问题：

1. 相对贡献被稀释（约 $1/L$）；
2. 梯度主信号趋同，深层难以差异化。

一种改法是给注意力本身加跨层残差：

$$
A^{(l)}=\operatorname{softmax}\left(\frac{QK^\top}{\sqrt{d_k}}\right)+\alpha A^{(l-1)}.
$$

这样深层不必从零学习注意力模式，可以直接继承浅层已经有效的模式，再在其上做修正。

它不改变 Pre-LN 的恒等主路，只是给注意力矩阵额外提供一条跨层通路。

## 八、常见错误

1. **说“Pre-LN 梯度不会消失”**：它有恒等通道，梯度更稳定，但不代表任何情况下都不消失。
2. **说“Post-LN 梯度必然爆炸”**：容易不稳定，但实际是否爆炸取决于初始化、学习率、深度和数据；warmup 等技术就是用来控制它的。
3. **把 LayerNorm 当成“缩小方差”**：它去掉均值和尺度两个方向，保留相对比例；Jacobian 是投影，不是简单缩放。
4. **把 $1/L$ 当成精确公式**：它是量级直觉，前提是每层贡献范数相近；实际网络不严格满足。
5. **忽略残差主路加的是归一化前的值**：Pre-LN 里残差加的是 $x_l$，不是 $\operatorname{LN}(x_l)$。

## 九、一句话

> Pre-LN 的残差主路是恒等映射，梯度有直达通道，稳定但深层贡献被稀释；Post-LN 的每层输出都要过归一化，梯度连乘，容易不稳定，但层间分工更明显。两者是稳定性和表达分工之间的权衡。
