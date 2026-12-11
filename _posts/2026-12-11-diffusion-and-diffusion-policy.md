---
layout: post
mathjax: true
title: "扩散模型与 Diffusion Policy"
date: 2026-12-11
description: "从前向加噪、反向去噪和 score 场讲到 Diffusion Policy 的动作分块、条件注入与滚动时域控制。"
categories: [技术]
tags: [扩散模型, 机器人, 深度学习]
---

> 扩散模型学习的是噪声或 score 场，用一串非齐次马尔科夫链把噪声输运到数据；Diffusion Policy 把同一套机制用于动作序列生成，并通过动作分块和滚动时域控制落地。

## 一、前向过程：固定的加噪链

设真实数据是 $x_0$。前向过程逐步加高斯噪声：

$$
q(x_t\mid x_{t-1})
=
\mathcal N\left(\sqrt{1-\beta_t}\,x_{t-1},\ \beta_t I\right),
$$

其中 $\beta_t\in(0,1)$ 是预设的噪声 schedule。

这个过程的转移核是固定的，不需要学习。它的作用是：把数据分布逐步推向标准高斯。

### 一步到位

令

$$
\alpha_t=1-\beta_t,\qquad
\bar\alpha_t=\prod_{s=1}^t\alpha_s.
$$

则

$$
x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\epsilon,
\qquad \epsilon\sim\mathcal N(0,I).
$$

随着 $t$ 增大，$\bar\alpha_t\to 0$，$x_t$ 越来越接近纯噪声。

这一步很关键：训练时不需要真的跑 $t$ 次加噪，直接按上式采样即可。

## 二、反向过程：学习去噪

真实的反向分布 $q(x_{t-1}\mid x_t)$ 难以直接计算。用神经网络近似：

$$
p_\theta(x_{t-1}\mid x_t)
=
\mathcal N\left(\mu_\theta(x_t,t),\ \Sigma_t\right).
$$

模型通常预测噪声 $\epsilon_\theta(x_t,t)$，再算均值：

$$
\mu_\theta(x_t,t)
=
\frac{1}{\sqrt{\alpha_t}}
\left(
x_t-\frac{\beta_t}{\sqrt{1-\bar\alpha_t}}
\epsilon_\theta(x_t,t)
\right).
$$

训练损失就是预测噪声和真实噪声的均方误差：

$$
\mathcal L
=
\mathbb E_{x_0,\epsilon,t}
\left[
\left\|
\epsilon-\epsilon_\theta(x_t,t)
\right\|^2
\right].
$$

虽然形式简单，它背后是最大化证据下界（ELBO）的推导结果。

## 三、Score 视角

噪声预测和 score 是等价的。

前向过程写成

$$
x_t=\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\epsilon,
$$

则对数密度的梯度（score）满足

$$
\nabla_{x_t}\log q(x_t)
=
-\frac{\epsilon}{\sqrt{1-\bar\alpha_t}}.
$$

所以模型预测噪声，等价于预测“往哪个方向走能让密度变大”。

反向采样就是沿着 score 指的方向，把噪声一步步推到高概率区域。

## 四、为什么不能一步到位

直接从噪声预测 $x_0$，等价于学习一个非常复杂的分布。对多峰分布，回归模型容易输出各峰的平均值。

例如机器人前方有柱子，左绕和右绕都可行。用均方误差训练“预测动作”的模型，模型会输出两者的平均，也就是直直撞上去。

扩散模型把“一步预测”拆成很多步小幅修正：

- 每一步只学习“往哪个方向走一点”；
- 多个峰可以被保留；
- 推理时随机性让模型选择其中一个峰走到底。

这就是为什么扩散模型能处理多模态分布，而普通回归不能。

## 五、采样

标准 DDPM 采样：

1. 从纯噪声开始：

$$
x_T\sim\mathcal N(0,I).
$$

2. 对 $t=T,T-1,\dots,1$：

- 预测噪声 $\hat\epsilon=\epsilon_\theta(x_t,t)$；
- 算均值 $\mu_\theta(x_t,t)$；
- 采样

$$
x_{t-1}\sim\mathcal N\left(\mu_\theta(x_t,t),\ \Sigma_t\right).
$$

3. 输出 $x_0$。

中间注入的随机性（Langevin 项）有两个作用：

- 防止陷入局部最优；
- 保持生成样本的多样性。

## 六、Diffusion Policy

Diffusion Policy 把扩散模型从图像生成搬到机器人动作生成。

### 6.1 生成动作序列

- 图像生成：输出 $H\times W\times 3$ 的像素；
- 动作生成：输出 $T_{\text{horizon}}\times D_{\text{action}}$ 的动作序列。

一次生成未来若干步的动作（action chunk），保证时序一致性和动作平滑。

### 6.2 条件注入

无条件扩散建模 $p(x)$；Diffusion Policy 建模

$$
p(x\mid \text{Obs}),
$$

其中 Obs 是图像、关节状态、雷达等观测。

条件通过视觉编码器和条件模块（FiLM、cross-attention 等）进入去噪网络。它改变每一步的 score 方向，把采样引导到符合当前环境的动作区域。

### 6.3 滚动时域控制

推理一次要几十步，机器人不能等太久。常用做法：

1. 获取当前观测；
2. 生成未来 $H$ 步的动作；
3. 只执行前 $M$ 步（$M<H$）；
4. 重新获取观测，重新生成。

这叫滚动时域控制（receding horizon control）：每次只执行一小段，但每次都重新规划。它同时兼顾长远规划和实时修正。

### 6.4 网络骨架

- **CNN / 1D U-Net**：把时间轴当作一维空间，擅长局部时间依赖，训练和推理较快。
- **Transformer / DiT**：把时间步当作 token，擅长长程依赖，表达能力强，计算量大。

## 七、和 VAE、贝叶斯的关系

- **VAE**：把高维数据压缩到连续隐空间，一步解码；生成容易模糊。
- **Diffusion**：在像素或隐空间里多步去噪，生成质量高；推理慢。
- **Latent Diffusion**：先用 VAE 压缩到隐空间，再在隐空间里跑 Diffusion，兼顾质量和速度。
- **贝叶斯**：提供“用观测更新后验”的静态视角；扩散的反向过程可以看成在每一步用观测和噪声模型做条件推断。

## 八、常见错误

1. **把扩散模型当成“加噪再减噪”的纯技巧**：它的核心是学习 score 场和分布输运。
2. **认为前向过程需要学习**：前向是固定的高斯链，只有反向去噪网络需要训练。
3. **认为步数越多一定越好**：步数多通常更精细，但推理更慢；步数太少会粗糙。
4. **认为随机性可以去掉**：随机性是保持多样性和避免局部最优的一部分；DDIM 等确定性采样是另一套权衡。
5. **把条件注入当成简单拼接**：条件会改变每一步的 score 场，影响整条采样路径。
6. **把 Diffusion Policy 当成“图像扩散换个输出”**：它还包含动作分块、条件注入、滚动时域控制等工程特化。

## 九、一句话

> 前向过程用固定高斯链把数据变成噪声；反向过程学习 score/噪声，用一串非齐次转移核把噪声输运回数据；Diffusion Policy 把这套输运用于动作序列，并用分块和滚动时域控制让它能实时执行。
