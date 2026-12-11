---
layout: post
mathjax: true
title: "曲面、切平面与法向量：一条主线"
date: 2026-12-11
description: "从隐式、显式、参数三种表示出发，把曲面法向量、切平面、曲线切向量和交线切向量串成一条主线。"
categories: [技术]
tags: [微积分, 几何, 线性代数]
---

> 曲面的法向量垂直于切平面，曲线的切向量平行于切线。所有公式都是这一条几何事实在不同表示下的写法。

## 一、要解决的问题

给定一张曲面或一条曲线，常见任务只有三类：

1. 求某点的法向量或切向量；
2. 写切平面、切线、法平面；
3. 判断方向（上侧/下侧、外法向/内法向）。

先把四条关系记住：

- 曲面 $S$ 在点 $P$ 的法向量 $\boldsymbol n$ 垂直于 $S$ 在 $P$ 的切平面。
- 曲线 $C$ 在点 $P$ 的切向量 $\boldsymbol T$ 平行于 $C$ 在 $P$ 的切线。
- 交线 $C=S_1\cap S_2$ 的切向量同时垂直于两个曲面的法向量，所以 $\boldsymbol T=\boldsymbol n_1\times\boldsymbol n_2$。
- 参数曲面 $\boldsymbol r(u,v)$ 的法向量同时垂直于两条参数曲线的切向量，所以 $\boldsymbol n=\boldsymbol r_u\times\boldsymbol r_v$。

后面所有公式，都是这四条关系的具体写法。

## 二、曲面的三种表示

### 2.1 隐式表示：$F(x,y,z)=0$

$F$ 的等值面是曲面。梯度

$$
\nabla F=(F_x,F_y,F_z)
$$

垂直于等值面，所以它就是法向量：

$$
\boldsymbol n=\nabla F.
$$

在点 $P_0(x_0,y_0,z_0)$ 的切平面：

$$
F_x(P_0)(x-x_0)+F_y(P_0)(y-y_0)+F_z(P_0)(z-z_0)=0.
$$

### 2.2 显式表示：$z=f(x,y)$

令

$$
F(x,y,z)=f(x,y)-z=0.
$$

则

$$
\nabla F=(f_x,f_y,-1).
$$

所以法向量可以写成

$$
\boldsymbol n=(f_x,f_y,-1),
$$

也可以整体取反，写成

$$
\boldsymbol n=(-f_x,-f_y,1).
$$

后者 $z$ 分量为正，指向上方；前者指向下方。题目要“上侧法向量”时选后者。

切平面：

$$
z-z_0=f_x(x_0,y_0)(x-x_0)+f_y(x_0,y_0)(y-y_0).
$$

### 2.3 参数表示：$\boldsymbol r(u,v)=(x(u,v),y(u,v),z(u,v))$

固定 $v$、让 $u$ 变化，得到一条参数曲线，其切向量是

$$
\boldsymbol r_u=\left(\frac{\partial x}{\partial u},\frac{\partial y}{\partial u},\frac{\partial z}{\partial u}\right).
$$

固定 $u$、让 $v$ 变化，得到另一条参数曲线，其切向量是

$$
\boldsymbol r_v=\left(\frac{\partial x}{\partial v},\frac{\partial y}{\partial v},\frac{\partial z}{\partial v}\right).
$$

两条切向量都在曲面上，所以它们的叉乘垂直于曲面：

$$
\boldsymbol n=\boldsymbol r_u\times\boldsymbol r_v
=
\begin{vmatrix}
\boldsymbol i&\boldsymbol j&\boldsymbol k\\
x_u&y_u&z_u\\
x_v&y_v&z_v
\end{vmatrix}.
$$

在点 $\boldsymbol r(u_0,v_0)$ 的切平面：

$$
(\boldsymbol r-\boldsymbol r(u_0,v_0))\cdot(\boldsymbol r_u\times\boldsymbol r_v)=0.
$$

## 三、曲线的两种表示

### 3.1 参数表示：$\boldsymbol r(t)=(x(t),y(t),z(t))$

切向量就是导数：

$$
\boldsymbol T=\boldsymbol r'(t)=(x'(t),y'(t),z'(t)).
$$

在 $t_0$ 处的切线（点向式）：

$$
\frac{x-x_0}{x'(t_0)}
=
\frac{y-y_0}{y'(t_0)}
=
\frac{z-z_0}{z'(t_0)}.
$$

法平面（垂直于切线）：

$$
x'(t_0)(x-x_0)+y'(t_0)(y-y_0)+z'(t_0)(z-z_0)=0.
$$

### 3.2 交线表示：$\begin{cases}F(x,y,z)=0\\G(x,y,z)=0\end{cases}$

交线同时在两张曲面上，所以它的切向量同时垂直于 $\nabla F$ 和 $\nabla G$：

$$
\boldsymbol T=\nabla F\times\nabla G
=
\begin{vmatrix}
\boldsymbol i&\boldsymbol j&\boldsymbol k\\
F_x&F_y&F_z\\
G_x&G_y&G_z
\end{vmatrix}.
$$

再用点向式写切线。

## 四、题型对照

| 题目问什么 | 识别特征 | 先算什么 | 用什么写答案 |
|---|---|---|---|
| 隐式曲面切平面 | 给出 $F(x,y,z)=0$ 和点 | $\nabla F$ | 点法式 |
| 显式曲面切平面 | 给出 $z=f(x,y)$ 和点 | $f_x,f_y$ | $z-z_0=f_x\Delta x+f_y\Delta y$ |
| 参数曲面切平面 | 给出 $\boldsymbol r(u,v)$ 和参数 | $\boldsymbol r_u,\boldsymbol r_v$ 再叉乘 | 点法式 |
| 参数曲线切线 | 给出 $\boldsymbol r(t)$ 和 $t_0$ | $\boldsymbol r'(t_0)$ | 点向式 |
| 两曲面交线切线 | 给出 $F=0,G=0$ 和交点 | $\nabla F,\nabla G$ 再叉乘 | 点向式 |
| 方向导数 | 给出函数和方向 | $\nabla u$ 和单位方向 $\boldsymbol e$ | $\nabla u\cdot\boldsymbol e$ |

## 五、易错点

1. **叉乘顺序**：$\boldsymbol r_u\times\boldsymbol r_v$ 与 $\boldsymbol r_v\times\boldsymbol r_u$ 方向相反。一般取让 $z$ 分量为正的那个，或者按题目要求取外侧/上侧。
2. **显式法向量的符号**：$(f_x,f_y,-1)$ 指向下，$(-f_x,-f_y,1)$ 指向上。不要只记一个。
3. **单位化的时机**：先写普通法向量，确认方向正确，最后再除以模长。过早单位化只会让计算变复杂。
4. **交线切向量**：是 $\nabla F\times\nabla G$，不是 $\nabla F\cdot\nabla G$，也不是其中一个梯度。
5. **切平面公式里每一项都要有位移**：$F_y$ 后面是 $(y-y_0)$，不是单独的 $F_y$。
6. **参数曲面不要用 $\nabla$**：参数表示下没有天然的 $F$，法向量来自 $\boldsymbol r_u\times\boldsymbol r_v$。

## 六、一句话

> 曲面法向量垂直于切平面，曲线切向量平行于切线；隐式用梯度，参数用叉乘；交线切向量是两个法向量的叉乘。所有题型都是这一句话的展开。
