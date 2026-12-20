"use strict";

const coffeeArt = (() => {
  const liquids = {
    water: { bend: 4, width: 3.8, speed: 480, highlight: "#f9efd3",
      colors: ["#878c72a0", "#e5e1c1c4", "#fff1d8dd", "#a4a388bc"] },
    coffee: { bend: 1, width: 2.8, speed: 620, highlight: "#f0bf7e",
      colors: ["#49271a", "#a96735", "#e1a261", "#844523"] },
    milk: { bend: 3, width: 6.6, speed: 540, highlight: "#fff4df",
      colors: ["#aa9473", "#e8d3b0", "#fff2d9", "#c4a782"] },
    foam: { bend: 2, width: 8.4, speed: 710, highlight: "#fff6e5",
      colors: ["#c2aa87", "#f7e7cb", "#fff5e1", "#dbc3a1"] }
  };

  function gradient(ctx, x1, y1, x2, y2, colors) {
    const paint = ctx.createLinearGradient(x1, y1, x2, y2);
    colors.forEach((color, index) => paint.addColorStop(index / (colors.length - 1), color));
    return paint;
  }

  function paint(ctx, path, fill, stroke, width = 1) {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
  }

  function shape(ctx, path, fill, stroke, width) {
    paint(ctx, new Path2D(path), fill, stroke, width);
  }

  function oval(ctx, x, y, rx, ry, fill, stroke) {
    const path = new Path2D();
    path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    paint(ctx, path, fill, stroke);
  }

  function shadow(ctx, x, y, rx, ry) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    fade.addColorStop(0, "#19180e99");
    fade.addColorStop(1, "#19180e00");
    oval(ctx, 0, 0, 1, 1, fade);
    ctx.restore();
  }

  function ripples(ctx, x, y, radius, depth, strength, time, color = "#f8ca8c") {
    if (strength < .025) return;
    ctx.save();
    for (let index = 0; index < 2; index++) {
      const age = (time / 680 + index * .5) % 1;
      ctx.globalAlpha = strength * (1 - age) ** 2 * .6;
      oval(ctx, x, y, 2 + age * radius, .7 + age * depth, null, color);
    }
    ctx.restore();
  }

  function stream(ctx, fromX, fromY, toX, toY, material, strength, time, motion, dropletsOnly = false, widthScale = 1) {
    if (strength < .025 || toY - fromY < 3) return;
    const { bend, width, speed, highlight, colors } = liquids[material];
    const middleX = (fromX + toX) / 2 + bend;
    const middleY = (fromY + toY) / 2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, strength * 1.18);
    if (!dropletsOnly) {
      const radius = width * (.36 + strength * .64) * widthScale;
      const fall = new Path2D();
      fall.moveTo(fromX - radius, fromY);
      fall.quadraticCurveTo(middleX - radius * .68, middleY, toX - radius * .36, toY);
      fall.lineTo(toX + radius * .36, toY);
      fall.quadraticCurveTo(middleX + radius * .54, middleY, fromX + radius * .66, fromY);
      fall.closePath();
      const color = gradient(ctx, fromX - radius, middleY, fromX + radius, middleY, colors);
      paint(ctx, fall, color);
    }
    if (motion || dropletsOnly) {
      for (let index = 0; index < 3; index++) {
        const age = (index / 3 + (motion ? time / speed : .27)) % 1;
        const fraction = age ** 1.6;
        const x = (1 - fraction) ** 2 * fromX + 2 * fraction * (1 - fraction) * middleX + fraction ** 2 * toX;
        const y = fromY + (toY - fromY) * fraction;
        const drop = (.8 + fraction * .5) * (.6 + strength * .4) * widthScale;
        oval(ctx, x, y, drop * (dropletsOnly ? 1.28 : .78), 1.5 + fraction * 1.3,
          dropletsOnly ? "#b97642" : highlight);
        if (dropletsOnly) oval(ctx, x - .35, y - .55, .42, .86, highlight);
      }
    }
    ctx.restore();
  }

  return { gradient, paint, shape, oval, shadow, ripples, stream };
})();
