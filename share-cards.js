(() => {
  'use strict';

  const size = 1080;
  const palette = { strength: '#f6abd0', cardio: '#89e7e3', focus: '#c5a9ff' };
  const font = 'system-ui, -apple-system, "Segoe UI", sans-serif';

  function loadImage(src) {
    return new Promise(resolve => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = src;
    });
  }

  function rounded(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function write(ctx, text, x, y, { color = '#f6f4f8', px = 32, weight = 600, width = Infinity, align = 'left' } = {}) {
    ctx.font = `${weight} ${px}px ${font}`;
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = align;
    if (ctx.measureText(text).width > width) {
      const chars = Array.from(text);
      while (chars.length && ctx.measureText(`${chars.join('')}…`).width > width) chars.pop();
      text = `${chars.join('')}…`;
    }
    ctx.fillText(text, x, y);
  }

  function drawProfile(ctx, name, avatar) {
    const x = 962, y = 105, radius = 38;
    ctx.beginPath();
    ctx.arc(x, y, radius + 5, 0, Math.PI * 2);
    ctx.fillStyle = '#5c4d68';
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.clip();
    if (avatar) {
      const crop = Math.min(avatar.naturalWidth, avatar.naturalHeight);
      ctx.drawImage(avatar, (avatar.naturalWidth - crop) / 2, (avatar.naturalHeight - crop) / 2, crop, crop,
        x - radius, y - radius, radius * 2, radius * 2);
    } else {
      ctx.fillStyle = '#322938';
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      write(ctx, Array.from(name)[0]?.toUpperCase() || 'J', x, y, { px: 36, align: 'center' });
    }
    ctx.restore();
    write(ctx, name, 902, y - 1, { px: 28, align: 'right', width: 400 });
  }

  function drawRow(ctx, row, y) {
    const accent = palette[row.key];
    rounded(ctx, 76, y, 928, 135, 23);
    ctx.fillStyle = '#19181e';
    ctx.fill();
    ctx.strokeStyle = '#383441';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    rounded(ctx, 99, y + 22, 9, 45, 4);
    ctx.fillStyle = accent;
    ctx.fill();
    write(ctx, row.label, 128, y + 41, { color: accent, px: 31, width: 390 });
    write(ctx, row.value, 963, y + 41, { align: 'right', px: 33, width: 425 });
    write(ctx, row.detail, 128, y + (row.ratio === undefined ? 96 : 78),
      { color: '#bcb6c6', px: 24, weight: 500, width: 835 });

    if (row.ratio !== undefined) {
      rounded(ctx, 128, y + 106, 835, 8, 4);
      ctx.fillStyle = '#35313e';
      ctx.fill();
      const width = 835 * Math.max(0, Math.min(row.ratio, 1));
      if (width > 0) {
        rounded(ctx, 128, y + 106, width, 8, 4);
        ctx.fillStyle = accent;
        ctx.fill();
      }
    }
  }

  async function makeShareImage(model) {
    const [logo, avatar] = await Promise.all([loadImage('./assets/icon-192.png'), loadImage(model.avatar)]);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const background = ctx.createLinearGradient(0, 0, size, size);
    background.addColorStop(0, '#221728');
    background.addColorStop(.45, '#111017');
    background.addColorStop(1, '#101319');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, size, size);

    const glow = ctx.createRadialGradient(1040, 200, 0, 1040, 200, 590);
    glow.addColorStop(0, '#694b823d');
    glow.addColorStop(1, '#694b8200');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
    if (logo) ctx.drawImage(logo, 76, 63, 84, 84);
    write(ctx, 'jalu.', logo ? 182 : 76, 96, { px: 46, weight: 800 });
    write(ctx, 'FITNESS TRACKER', logo ? 184 : 78, 131, { px: 15, color: '#bfafc8' });
    drawProfile(ctx, model.name, avatar);

    write(ctx, model.period, 76, 221, { color: '#d4bbed', px: 24, width: 920 });
    write(ctx, model.title, 76, 289, { px: 63, weight: 750, width: 928 });
    write(ctx, model.summary, 76, 350, { px: 30, color: '#bdb6c8', weight: 500, width: 920 });
    model.rows.forEach((row, index) => drawRow(ctx, row, 403 + 153 * index));

    ctx.strokeStyle = '#393340';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(76, 912);
    ctx.lineTo(1004, 912);
    ctx.stroke();
    write(ctx, 'Record and share yours with #Jalu', 76, 962, { color: '#f6abd0', px: 30, width: 920 });
    write(ctx, model.url.replace(/^https?:\/\//, ''), 76, 1006, { color: '#bdb6c8', px: 24, weight: 500, width: 920 });

    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not create the card')), 'image/png');
    });
  }

  window.JaluShareCards = { makeShareImage };
})();
