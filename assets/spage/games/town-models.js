// Mô hình 3D low-poly cho "Phố Tiếng Anh": tự dựng bằng khối cơ bản (không tải ảnh, không dùng mô hình ngoài).
// Mỗi mô hình gom về MỘT lưới có màu theo đỉnh để vẽ nhanh trên máy yếu.
// Quy ước: mặt đất ở y = 0, mặt trước quay về phía nam (+z), kích thước khoảng 2–4 đơn vị.
window.MCE_TOWN_MODELS = (THREE) => {
    const C = {
        ink: 0x142957, blue: 0x2864dc, sky: 0x8fd0f5, orange: 0xf5823b, sun: 0xf9d64b, red: 0xda251d, flagYellow: 0xffde00,
        white: 0xfbf8f1, cream: 0xf3e3c3, sand: 0xf0d595, wood: 0x9a6a3f, darkWood: 0x6b4527, roof: 0xb8473a, tile: 0x8e3b2f,
        gold: 0xf2b632, leaf: 0x58b85c, leaf2: 0x3f9a52, dark: 0x2f7d46, grass: 0x9bd36a, rock: 0x9aa0a6, rock2: 0x7d858f,
        stone: 0xc9c1b0, brick: 0xc0603f, water: 0x4fb7e8, deep: 0x2f8fd0, glass: 0x7cc3f0, grey: 0x8a94a6, steel: 0xd7dde6,
        pink: 0xf39bc0, black: 0x2b2b33, skin: 0xf2c79e, green: 0x3fae5a, lime: 0xc6e67a, cloud: 0xffffff, bronze: 0xa97142,
    };
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    const tint = new THREE.Color();

    // Bộ ghép: thêm từng khối (đã đặt vị trí, xoay, tô màu) rồi gộp thành một BufferGeometry.
    class Kit {
        constructor() { this.parts = []; }
        put(geo, color, o = {}, lift = 0) {
            const g = geo.index ? geo.toNonIndexed() : geo;
            if (g !== geo) geo.dispose();
            g.deleteAttribute('uv');
            e.set(o.rx || 0, o.ry || 0, o.rz || 0);
            q.setFromEuler(e);
            const s = o.s ?? 1;
            sc.set(o.sx ?? s, o.sy ?? s, o.sz ?? s);
            v.set(o.x || 0, (o.y || 0) + (o.mid ? 0 : lift * (o.sy ?? s)), o.z || 0);
            m4.compose(v, q, sc);
            g.applyMatrix4(m4);
            this.parts.push([g, color]);
            return this;
        }
        // y = đáy của khối (trừ khi mid: true).
        box(w, h, d, c, o = {}) { return this.put(new THREE.BoxGeometry(w, h, d), c, o, h / 2); }
        cyl(rt, rb, h, c, o = {}, seg = 8) { return this.put(new THREE.CylinderGeometry(rt, rb, h, seg), c, o, h / 2); }
        cone(r, h, c, o = {}, seg = 6) { return this.put(new THREE.ConeGeometry(r, h, seg), c, o, h / 2); }
        ball(r, c, o = {}, detail = 0) { return this.put(new THREE.IcosahedronGeometry(r, detail), c, { ...o, mid: true }); }
        torus(r, t, c, o = {}, arc = Math.PI * 2, seg = 10) { return this.put(new THREE.TorusGeometry(r, t, 5, seg, arc), c, { ...o, mid: true }); }
        shape(shape, depth, c, o = {}) {
            const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
            g.translate(0, 0, -depth / 2);
            return this.put(g, c, { ...o, mid: true });
        }
        // Lăng trụ tam giác (mái nhà hai dốc): rộng w theo x, cao h, dài d theo z.
        prism(w, h, d, c, o = {}) {
            const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
            return this.shape(s, d, c, o);
        }
        // Mái chùa: mái bốn dốc thấp, bốn góc cong vút lên.
        pagodaRoof(w, d, h, c, o = {}) {
            const { x = 0, y = 0, z = 0, ry = 0 } = o;
            this.cone(Math.SQRT1_2, h, c, { x, y, z, ry: ry + Math.PI / 4, sx: w, sz: d }, 4);
            const cos = Math.cos(ry);
            const sin = Math.sin(ry);
            for (const [ax, az] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
                const lx = ax * w * 0.5;
                const lz = az * d * 0.5;
                this.cone(0.07, 0.28, c, { x: x + lx * cos + lz * sin, y: y + 0.02, z: z - lx * sin + lz * cos, rz: -ax * 0.5, rx: az * 0.5 }, 4);
            }
            return this;
        }
        build() {
            let count = 0;
            for (const [g] of this.parts) count += g.attributes.position.count;
            const pos = new Float32Array(count * 3);
            const nor = new Float32Array(count * 3);
            const col = new Float32Array(count * 3);
            let at = 0;
            for (const [g, color] of this.parts) {
                if (!g.attributes.normal) g.computeVertexNormals();
                pos.set(g.attributes.position.array, at * 3);
                nor.set(g.attributes.normal.array, at * 3);
                tint.set(color);
                for (let i = 0; i < g.attributes.position.count; i += 1) {
                    col[(at + i) * 3] = tint.r; col[(at + i) * 3 + 1] = tint.g; col[(at + i) * 3 + 2] = tint.b;
                }
                at += g.attributes.position.count;
                g.dispose();
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
            geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
            geo.computeBoundingSphere();
            this.parts = [];
            return geo;
        }
    }

    // ---------- Chi tiết dùng chung ----------
    const star = (outer) => {
        const s = new THREE.Shape();
        for (let i = 0; i < 10; i += 1) {
            const r = i % 2 === 0 ? outer : outer * 0.4;
            const a = Math.PI / 2 + (i * Math.PI) / 5;
            if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        s.closePath();
        return s;
    };
    // Quốc kỳ Việt Nam (nền đỏ, sao vàng năm cánh) trên cột cờ; cờ hướng về phía +x.
    const flag = (k, x, y, z, w = 0.8, pole = 1.6, ry = 0) => {
        k.cyl(0.035, 0.045, pole, C.white, { x, y, z });
        k.ball(0.06, C.gold, { x, y: y + pole + 0.04, z });
        const h = w * 2 / 3;
        const fx = x + Math.cos(ry) * w / 2;
        const fz = z - Math.sin(ry) * w / 2;
        const fy = y + pole - h / 2 - 0.04;
        k.box(w, h, 0.03, C.red, { x: fx, y: fy, z: fz, ry, mid: true });
        for (const side of [1, -1]) {
            k.shape(star(h * 0.3), 0.01, C.flagYellow, {
                x: fx + Math.sin(ry) * 0.022 * side, y: fy, z: fz + Math.cos(ry) * 0.022 * side, ry,
            });
        }
        return k;
    };
    const tree = (k, x, z, s = 1, kind = 'round', y = 0) => {
        if (kind === 'pine') {
            k.cyl(0.06 * s, 0.08 * s, 0.35 * s, C.darkWood, { x, y, z }, 5);
            k.cone(0.42 * s, 0.7 * s, C.dark, { x, y: y + 0.25 * s, z }, 6);
            k.cone(0.3 * s, 0.55 * s, C.leaf2, { x, y: y + 0.65 * s, z }, 6);
        } else if (kind === 'palm') {
            const lean = 0.25;
            for (let i = 0; i < 4; i += 1) k.cyl(0.06 * s, 0.075 * s, 0.4 * s, C.wood, { x: x + i * lean * 0.12 * s, y: y + i * 0.38 * s, z, rz: -lean * 0.5 }, 5);
            const tx = x + 0.45 * lean * s;
            const ty = y + 1.55 * s;
            for (let i = 0; i < 6; i += 1) {
                const a = (i / 6) * Math.PI * 2;
                k.box(0.75 * s, 0.04 * s, 0.17 * s, i % 2 ? C.leaf : C.leaf2, { x: tx + Math.cos(a) * 0.32 * s, y: ty, z: z - Math.sin(a) * 0.32 * s, ry: a, rz: -0.35, mid: true });
            }
            k.ball(0.07 * s, C.darkWood, { x: tx + 0.06 * s, y: ty - 0.08 * s, z: z + 0.05 * s });
        } else if (kind === 'blossom') {
            k.cyl(0.05 * s, 0.08 * s, 0.4 * s, C.darkWood, { x, y, z }, 5);
            k.ball(0.36 * s, C.white, { x, y: y + 0.62 * s, z });
            k.ball(0.22 * s, C.pink, { x: x + 0.2 * s, y: y + 0.7 * s, z: z + 0.12 * s });
        } else if (kind === 'fruit') {
            k.cyl(0.06 * s, 0.08 * s, 0.35 * s, C.darkWood, { x, y, z }, 5);
            k.ball(0.38 * s, C.leaf2, { x, y: y + 0.62 * s, z }, 0);
            k.ball(0.07 * s, C.sun, { x: x + 0.3 * s, y: y + 0.55 * s, z: z + 0.15 * s });
            k.ball(0.07 * s, C.orange, { x: x - 0.2 * s, y: y + 0.5 * s, z: z + 0.27 * s });
        } else {
            k.cyl(0.06 * s, 0.08 * s, 0.35 * s, C.darkWood, { x, y, z }, 5);
            k.ball(0.36 * s, C.leaf, { x, y: y + 0.6 * s, z });
        }
        return k;
    };
    const house = (k, x, z, w, d, h, wall, roofC, ry = 0, y = 0) => {
        k.box(w, h, d, wall, { x, y, z, ry });
        k.prism(w + 0.15, h * 0.7, d + 0.15, roofC, { x, y: y + h, z, ry: ry + Math.PI / 2 });
        k.box(w * 0.22, h * 0.55, 0.02, C.darkWood, { x: x + Math.sin(ry) * (d / 2 + 0.01), y, z: z + Math.cos(ry) * (d / 2 + 0.01), ry });
        return k;
    };
    const water = (k, r, x = 0, z = 0, sx = 1, sz = 1, color = C.water) => k.cyl(r, r, 0.05, color, { x, y: 0.01, z, sx, sz }, 14);
    const pond = (k, w, d, x = 0, z = 0) => k.box(w, 0.05, d, C.water, { x, y: 0.01, z });
    const person = (k, x, z, shirt = C.blue, hat = true, y = 0, s = 1) => {
        k.cyl(0.07 * s, 0.1 * s, 0.32 * s, shirt, { x, y, z }, 6);
        k.ball(0.08 * s, C.skin, { x, y: y + 0.4 * s, z });
        if (hat) k.cone(0.16 * s, 0.1 * s, C.sun, { x, y: y + 0.44 * s, z }, 8);
        return k;
    };
    const boat = (k, x, z, len = 1, color = C.wood, ry = 0, y = 0) => {
        k.box(len * 0.7, 0.14 * len, 0.32 * len, color, { x, y, z, ry });
        const cx = Math.cos(ry) * len * 0.42;
        const cz = -Math.sin(ry) * len * 0.42;
        k.cone(0.16 * len, 0.28 * len, color, { x: x + cx, y: y + 0.07 * len, z: z + cz, rz: -Math.PI / 2, ry, mid: true, sy: 1 }, 4);
        k.cone(0.16 * len, 0.28 * len, color, { x: x - cx, y: y + 0.07 * len, z: z - cz, rz: Math.PI / 2, ry, mid: true }, 4);
        return k;
    };
    const rocks = (k, pts, color = C.rock) => { for (const [x, z, r, h = r] of pts) k.ball(r, color, { x, y: h * 0.4, z, sy: h / r }); return k; };
    const lanterns = (k, x, y, z, n = 4, spread = 0.9) => {
        const colors = [C.red, C.sun, C.orange, C.pink];
        for (let i = 0; i < n; i += 1) k.ball(0.09, colors[i % 4], { x: x - spread / 2 + (spread * i) / Math.max(1, n - 1), y, z, sy: 1.3 }, 0);
        return k;
    };
    const mountain = (k, x, z, r, h, color = C.leaf2, top = C.rock, seg = 7) => {
        k.cone(r, h, color, { x, y: 0, z }, seg);
        k.cone(r * 0.36, h * 0.36, top, { x, y: h * 0.64 + 0.01, z }, seg);
        return k;
    };
    const chamTower = (k, x, z, s = 1) => {
        k.box(0.9 * s, 0.25 * s, 0.9 * s, C.brick, { x, y: 0, z });
        k.box(0.7 * s, 1.1 * s, 0.7 * s, C.brick, { x, y: 0.25 * s, z });
        k.box(0.22 * s, 0.6 * s, 0.03, C.darkWood, { x, y: 0.3 * s, z: z + 0.36 * s });
        let y = 1.35 * s;
        let w = 0.62 * s;
        for (let i = 0; i < 3; i += 1) {
            k.box(w, 0.3 * s, w, i % 2 ? 0xa64e33 : C.brick, { x, y, z });
            for (const [ax, az] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.cone(0.06 * s, 0.18 * s, C.brick, { x: x + ax * w / 2, y: y + 0.3 * s, z: z + az * w / 2 }, 4);
            y += 0.3 * s;
            w *= 0.75;
        }
        k.cone(w * 0.8, 0.4 * s, 0xa64e33, { x, y, z, ry: Math.PI / 4 }, 4);
    };
    const bridgeDeck = (k, len, color, y = 0.35, w = 0.5) => {
        k.box(len, 0.1, w, color, { y });
        for (let i = -1; i <= 1; i += 1) k.box(0.12, y, 0.12, C.stone, { x: (i * len) / 3 });
        return k;
    };

    // ---------- Các nơi nổi tiếng ----------
    const B = {
        lakeTower(k) {
            water(k, 1.5, 0, 0, 1.15, 0.85);
            k.cyl(0.32, 0.36, 0.1, C.grass, { y: 0.03 });
            k.box(0.4, 0.3, 0.3, C.cream, { y: 0.12 });
            k.box(0.3, 0.25, 0.22, C.cream, { y: 0.42 });
            k.box(0.2, 0.2, 0.16, C.cream, { y: 0.67 });
            k.pagodaRoof(0.3, 0.26, 0.16, C.tile, { y: 0.87 });
            tree(k, 0.12, -0.18, 0.4);
            // Cầu Thê Húc đỏ và đền Ngọc Sơn.
            k.torus(0.55, 0.05, C.red, { x: -1.05, y: 0.06, z: 0.55, ry: 0.6 }, Math.PI);
            house(k, -1.55, 0.15, 0.45, 0.4, 0.3, C.cream, C.tile);
            tree(k, 1.4, -0.6, 0.7); tree(k, -1.2, -0.75, 0.65); tree(k, 1.55, 0.6, 0.6, 'fruit');
        },
        pavilionGate(k) {
            k.box(2.2, 0.08, 1.4, C.stone, {});
            k.box(1.2, 0.7, 0.6, C.cream, { y: 0.08 });
            k.box(0.3, 0.45, 0.02, C.darkWood, { y: 0.08, z: 0.31 });
            k.pagodaRoof(1.35, 0.75, 0.25, C.tile, { y: 0.78 });
            k.box(0.7, 0.45, 0.45, C.gold, { y: 0.95 });
            k.cyl(0.14, 0.14, 0.02, C.white, { y: 1.17, z: 0.23, rx: Math.PI / 2, mid: true }, 12);
            k.torus(0.14, 0.025, C.darkWood, { y: 1.17, z: 0.24 }, Math.PI * 2, 12);
            k.pagodaRoof(0.9, 0.62, 0.32, C.tile, { y: 1.4 });
            for (const x of [-0.9, 0.9]) k.box(0.18, 0.6, 0.18, C.cream, { x, y: 0.08, z: 0.3 });
            water(k, 0.45, 0, -0.95, 1.8, 0.6);
            tree(k, -1.0, -0.4, 0.6); tree(k, 1.0, -0.4, 0.6);
        },
        citadelGate(k) {
            k.box(2.6, 0.55, 1.2, 0xa7837a, {});
            k.box(0.7, 0.55, 0.7, 0xa7837a, { x: -1.0, z: 0.75 });
            k.box(0.7, 0.55, 0.7, 0xa7837a, { x: 1.0, z: 0.75 });
            for (const x of [-0.55, 0, 0.55]) k.box(0.26, 0.36, 0.02, C.darkWood, { x, z: 0.61 });
            k.box(1.9, 0.3, 0.8, C.red, { y: 0.55 });
            k.pagodaRoof(2.1, 0.95, 0.3, C.gold, { y: 0.85 });
            k.box(1.0, 0.22, 0.6, C.red, { y: 1.05 });
            k.pagodaRoof(1.2, 0.75, 0.28, C.gold, { y: 1.27 });
            k.box(3.2, 0.05, 0.5, C.water, { y: 0.01, z: 1.55 });
            flag(k, 1.7, 0, -0.6, 0.7, 2.2);
        },
        pagodaTower(k) {
            k.box(1.4, 0.15, 1.4, C.stone, {});
            let y = 0.15;
            let r = 0.42;
            for (let i = 0; i < 7; i += 1) {
                const h = 0.34 - i * 0.015;
                k.cyl(r * 0.85, r * 0.9, h, i === 0 ? C.cream : 0xf6d9c0, { y }, 8);
                k.cyl(r * 1.15, r * 1.15, 0.05, C.tile, { y: y + h }, 8);
                y += h + 0.05;
                r *= 0.88;
            }
            k.cone(0.08, 0.4, C.gold, { y }, 6);
            house(k, 1.2, 0.3, 0.7, 0.5, 0.35, C.cream, C.tile, 0);
            tree(k, -1.0, 0.5, 0.6, 'pine');
        },
        port(k) {
            k.box(2.6, 0.12, 1.4, C.stone, {});
            const colors = [C.red, C.blue, C.orange, C.green, C.sun];
            for (let i = 0; i < 6; i += 1) k.box(0.55, 0.26, 0.24, colors[i % 5], { x: -0.9 + (i % 3) * 0.6, y: 0.12 + Math.floor(i / 3) * 0.26, z: -0.3 });
            k.box(0.12, 1.4, 0.12, C.orange, { x: 0.5, y: 0.12, z: 0.1 });
            k.box(0.12, 1.4, 0.12, C.orange, { x: 0.5, y: 0.12, z: 0.55 });
            k.box(1.6, 0.12, 0.12, C.orange, { x: 0.8, y: 1.45, z: 0.32, sz: 5 });
            boat(k, 0.6, 1.25, 2.0, C.blue);
            k.box(0.5, 0.3, 0.4, C.white, { x: 0.1, y: 0.14, z: 1.25 });
        },
        islandForest(k) {
            k.cyl(1.5, 1.7, 0.5, C.sand, { y: 0, sz: 0.8 }, 9);
            k.ball(1.3, C.leaf2, { y: 0.55, sy: 0.55, sz: 0.75 }, 1);
            for (const [x, z] of [[-0.6, 0.1], [0.3, -0.3], [0.7, 0.3], [-0.2, 0.5], [0.1, 0.05]]) tree(k, x, z, 0.7, 'round', 0.8);
            boat(k, 1.6, 0.9, 0.8, C.red, 0.5, 0.3);
        },
        dragonBridge(k) {
            k.box(3.6, 0.05, 1.3, C.water, { y: 0.01 });
            k.box(3.6, 0.1, 0.55, C.steel, { y: 0.3 });
            for (const x of [-1.2, 0, 1.2]) k.box(0.14, 0.3, 0.14, C.stone, { x });
            // Thân rồng vàng uốn lượn trên cầu.
            for (let i = 0; i < 26; i += 1) {
                const t = i / 25;
                const x = -1.6 + t * 3.2;
                const y = 0.55 + Math.abs(Math.sin(t * Math.PI * 2.5)) * 0.55;
                k.ball(0.12 - t * 0.04, C.gold, { x, y, z: 0 });
            }
            k.box(0.34, 0.24, 0.26, C.gold, { x: -1.78, y: 0.55, z: 0, mid: true });
            k.cone(0.07, 0.22, C.red, { x: -1.78, y: 0.72, z: 0.08 }, 4);
            k.cone(0.07, 0.22, C.red, { x: -1.78, y: 0.72, z: -0.08 }, 4);
            k.cone(0.12, 0.42, C.orange, { x: -2.15, y: 0.55, rz: Math.PI / 2, mid: true }, 6);
            k.cone(0.07, 0.25, C.sun, { x: -2.3, y: 0.55, rz: Math.PI / 2, mid: true }, 6);
        },
        coveredBridge(k) {
            k.box(2.6, 0.05, 1.0, C.water, { y: 0.01 });
            k.box(1.4, 0.18, 0.6, C.stone, { y: 0.02 });
            k.box(1.2, 0.36, 0.5, C.gold, { y: 0.2 });
            k.box(0.24, 0.26, 0.02, C.darkWood, { y: 0.22, z: 0.26 });
            k.pagodaRoof(1.4, 0.7, 0.3, C.tile, { y: 0.56 });
            house(k, 0.2, -0.75, 0.5, 0.36, 0.35, C.gold, C.tile, 0);
            lanterns(k, -0.4, 0.5, 0.36, 4, 0.8);
            house(k, -1.0, 0.85, 0.5, 0.36, 0.35, C.sun, C.tile, Math.PI);
            house(k, 1.0, 0.85, 0.5, 0.36, 0.35, C.gold, C.tile, Math.PI);
        },
        market(k) {
            k.box(2.4, 0.55, 1.3, C.cream, {});
            k.prism(2.5, 0.35, 1.4, C.roof, { y: 0.55, ry: Math.PI / 2, sx: 0.55, sz: 1 });
            k.box(0.6, 1.25, 0.6, C.cream, { z: 0.45 });
            k.box(0.7, 0.08, 0.7, C.roof, { y: 1.25, z: 0.45 });
            k.cyl(0.2, 0.2, 0.03, C.white, { y: 0.95, z: 0.76, rx: Math.PI / 2, mid: true }, 14);
            k.box(0.02, 0.15, 0.02, C.ink, { y: 0.95, z: 0.78 });
            k.box(0.1, 0.02, 0.02, C.ink, { x: 0.05, y: 0.95, z: 0.78, mid: true });
            for (const x of [-0.85, 0.85]) k.box(0.5, 0.05, 0.35, x < 0 ? C.red : C.blue, { x, y: 0.42, z: 0.75, rx: 0.3 });
        },
        skyscraper(k) {
            k.box(1.4, 0.1, 1.4, C.stone, {});
            const tiers = [[0.8, 3.2], [0.62, 4.1], [0.46, 4.9], [0.3, 5.5]];
            tiers.forEach(([w, h], i) => k.box(w, h, w, i % 2 ? C.glass : 0x9fd3f6, { y: 0.1, x: (i % 2 ? 0.08 : -0.06), z: (i > 1 ? -0.05 : 0.05) }));
            for (let y = 0.5; y < 5; y += 0.5) k.box(0.84, 0.03, 0.84, C.white, { y });
            k.cone(0.05, 0.8, C.steel, { y: 5.6 }, 4);
            tree(k, -0.6, 0.6, 0.5); tree(k, 0.6, 0.6, 0.5);
        },
        lighthouse(k, o) {
            k.ball(0.9, C.leaf2, { y: 0.05, sy: 0.4 }, 1);
            for (let i = 0; i < 5; i += 1) k.cyl(0.3 - i * 0.03, 0.33 - i * 0.03, 0.36, i % 2 ? C.red : C.white, { y: 0.3 + i * 0.36 }, 10);
            k.cyl(0.26, 0.26, 0.1, C.ink, { y: 2.1 }, 10);
            k.cyl(0.17, 0.17, 0.28, C.sun, { y: 2.2 }, 10);
            k.cone(0.24, 0.26, C.red, { y: 2.48 }, 10);
            house(k, 0.7, 0.35, 0.5, 0.45, 0.32, C.white, C.red, 0, 0.18);
            if (o.flag) flag(k, -0.65, 0.2, 0.3, 0.6, 1.4);
        },
        floatingMarket(k) {
            k.box(3.2, 0.05, 2.2, C.water, { y: 0.01 });
            const goods = [C.orange, C.sun, C.green, C.red, 0x8b5cf6];
            [[-0.9, -0.4, 0.2], [0.5, -0.5, -0.3], [-0.3, 0.55, 0.1], [1.0, 0.45, 0.4]].forEach(([x, z, ry], i) => {
                boat(k, x, z, 1.1, i % 2 ? C.wood : C.blue, ry, 0.04);
                for (let j = 0; j < 4; j += 1) k.ball(0.09, goods[(i + j) % 5], { x: x - 0.2 + j * 0.13, y: 0.26, z: z + (j % 2) * 0.06 });
                k.cyl(0.02, 0.02, 0.9, C.darkWood, { x: x + 0.3, y: 0.1, z });
                k.ball(0.1, goods[(i + 2) % 5], { x: x + 0.3, y: 1.02, z });
                person(k, x - 0.3, z, i % 2 ? C.red : C.blue, true, 0.18, 0.9);
            });
        },
        cableBridge(k) {
            k.box(3.8, 0.05, 1.4, C.water, { y: 0.01 });
            k.box(3.8, 0.1, 0.4, C.steel, { y: 0.42 });
            for (const x of [-0.85, 0.85]) {
                k.box(0.1, 1.7, 0.1, C.white, { x, z: 0.2, rx: -0.1 });
                k.box(0.1, 1.7, 0.1, C.white, { x, z: -0.2, rx: 0.1 });
                k.box(0.12, 0.6, 0.1, C.white, { x, y: 1.65 });
                for (let i = 1; i <= 4; i += 1) {
                    for (const side of [-1, 1]) {
                        const len = Math.hypot(i * 0.22, 1.5 - 0.45);
                        const ang = Math.atan2(i * 0.22, 1.5 - 0.45);
                        k.box(0.02, len, 0.02, C.steel, { x: x + side * i * 0.11, y: 0.47 + (1.5 - 0.45) / 2, rz: -side * ang, mid: true });
                    }
                }
            }
        },
        peak(k, o) {
            mountain(k, 0, 0, 1.6, o.summit ? 3.6 : 2.8, C.leaf2, C.rock, 7);
            mountain(k, 1.2, 0.6, 0.9, 1.6, C.leaf, C.leaf2, 6);
            mountain(k, -1.1, 0.5, 0.8, 1.3, C.leaf, C.leaf2, 6);
            if (o.summit) {
                k.cone(0.18, 0.35, C.steel, { y: 3.6 }, 3);
                k.box(0.04, 0.3, 0.04, C.white, { x: 0.25, y: 3.5 });
                flag(k, 0.25, 3.5, 0, 0.35, 0.45);
            }
            if (o.cable) {
                const len = Math.hypot(2.6, 3.1);
                k.box(0.03, len, 0.03, C.ink, { x: 1.2, y: 1.95, z: 1.0, rz: Math.atan2(2.6, 3.1), mid: true });
                k.box(0.22, 0.2, 0.18, C.red, { x: 1.7, y: 1.2, z: 1.0, mid: true });
            }
            k.ball(0.35, C.cloud, { x: -0.9, y: 2.1, z: 0.4, sx: 1.6 });
            k.ball(0.28, C.cloud, { x: 0.9, y: 2.6, z: -0.3, sx: 1.5 });
        },
        village(k) {
            house(k, -0.7, 0.1, 0.7, 0.55, 0.4, C.wood, 0xc89a5a, 0.2);
            house(k, 0.5, -0.4, 0.6, 0.5, 0.36, C.wood, 0xc89a5a, -0.3);
            house(k, 0.7, 0.6, 0.55, 0.45, 0.34, C.cream, C.roof, 0.1);
            tree(k, -0.2, -0.8, 0.7, 'fruit'); tree(k, -1.3, -0.5, 0.6); tree(k, 1.4, 0.0, 0.6, 'pine');
            pond(k, 0.7, 0.4, -0.5, 0.95);
            k.ball(0.06, C.pink, { x: -0.6, y: 0.08, z: 0.95 }); k.ball(0.06, C.pink, { x: -0.35, y: 0.08, z: 1.02 });
        },
        monument(k) {
            k.box(1.6, 0.15, 1.6, C.stone, {});
            k.box(0.8, 0.7, 0.8, C.stone, { y: 0.15 });
            k.box(0.2, 0.55, 0.16, C.bronze, { y: 0.85 });
            k.ball(0.12, C.bronze, { y: 1.5 });
            k.box(0.08, 0.6, 0.08, C.bronze, { x: 0.18, y: 1.35, rz: -0.3 });
            k.box(0.08, 0.5, 0.08, C.bronze, { x: -0.16, y: 1.0, rz: 0.4 });
            flag(k, 0.3, 1.5, 0, 0.6, 0.9);
            tree(k, -1.1, -0.6, 0.6, 'pine'); tree(k, 1.1, -0.6, 0.6, 'pine');
        },
        hillFlag(k) {
            k.ball(1.3, C.leaf, { y: 0, sy: 0.55 }, 1);
            flag(k, 0, 0.55, 0, 0.8, 1.6);
            // Xe tăng cũ, nay là di tích.
            k.box(0.6, 0.2, 0.36, 0x6f7b52, { x: 0.8, y: 0.25, z: 0.7 });
            k.box(0.32, 0.14, 0.26, 0x6f7b52, { x: 0.8, y: 0.45, z: 0.7 });
            k.box(0.4, 0.05, 0.05, 0x5b6645, { x: 1.1, y: 0.52, z: 0.7, mid: true });
        },
        pasture(k) {
            k.box(2.6, 0.04, 1.8, C.grass, {});
            for (let i = 0; i < 4; i += 1) k.box(2.2, 0.12, 0.18, C.dark, { y: 0.04, z: -0.65 + i * 0.28, x: -0.1 });
            for (const [x, z, ry] of [[-0.6, 0.6, 0.3], [0.5, 0.45, -0.5], [0.1, 0.8, 1.2]]) {
                k.box(0.42, 0.22, 0.2, C.white, { x, y: 0.16, z, ry });
                k.box(0.12, 0.1, 0.21, C.black, { x, y: 0.28, z, ry });
                k.box(0.14, 0.14, 0.14, C.white, { x: x + Math.cos(ry) * 0.26, y: 0.3, z: z - Math.sin(ry) * 0.26, ry });
                for (const lx of [-0.13, 0.13]) for (const lz of [-0.07, 0.07]) k.box(0.05, 0.16, 0.05, C.white, { x: x + lx * Math.cos(ry) + lz * Math.sin(ry), z: z - lx * Math.sin(ry) + lz * Math.cos(ry) });
            }
            for (let i = 0; i < 7; i += 1) k.box(0.04, 0.22, 0.04, C.wood, { x: -1.25 + i * 0.4, z: 0.95 });
            k.box(2.5, 0.03, 0.03, C.wood, { y: 0.17, z: 0.95 });
        },
        plumTrees(k) {
            k.ball(1.4, C.grass, { y: -0.3, sy: 0.4 }, 1);
            for (const [x, z, s] of [[-0.8, 0.2, 0.8], [0.0, -0.4, 0.9], [0.8, 0.3, 0.75], [-0.3, 0.7, 0.6], [0.5, -0.9, 0.6]]) tree(k, x, z, s, 'blossom', 0.15);
            house(k, 1.3, -0.4, 0.5, 0.4, 0.3, C.wood, 0xc89a5a, -0.4);
        },
        stalls(k) {
            const awn = [C.red, C.blue, C.orange, C.green];
            for (let i = 0; i < 4; i += 1) {
                const x = -1.05 + i * 0.7;
                k.box(0.55, 0.3, 0.4, C.cream, { x, z: 0.1 });
                k.box(0.62, 0.05, 0.5, awn[i], { x, y: 0.45, z: 0.15, rx: 0.15 });
                for (let j = 0; j < 3; j += 1) k.ball(0.06, awn[(i + j + 1) % 4], { x: x - 0.15 + j * 0.15, y: 0.34, z: 0.25 });
            }
            k.box(0.08, 0.9, 0.08, C.red, { x: -1.5, z: 0.75 });
            k.box(0.08, 0.9, 0.08, C.red, { x: 1.5, z: 0.75 });
            k.box(3.1, 0.22, 0.06, C.red, { y: 0.85, z: 0.75 });
            k.box(1.2, 0.12, 0.02, C.sun, { y: 0.9, z: 0.79 });
            person(k, 0.2, 0.75, C.orange); person(k, -0.6, 0.9, C.blue);
        },
        karstBay(k) {
            const pillars = [[-1.2, -0.3, 0.42, 1.9], [-0.4, -0.8, 0.5, 2.3], [0.6, -0.5, 0.4, 1.7], [1.3, 0.2, 0.36, 1.5], [-0.9, 0.7, 0.3, 1.2], [0.2, 0.3, 0.28, 1.0]];
            for (const [x, z, r, h] of pillars) {
                k.cyl(r * 0.7, r, h, C.rock, { x, z }, 6);
                k.ball(r * 0.78, C.leaf2, { x, y: h, z, sy: 0.55 });
            }
            // Thuyền buồm nâu đỏ trên vịnh.
            boat(k, 0.6, 1.2, 1.1, C.darkWood, 0.2, 0);
            k.box(0.02, 0.8, 0.02, C.darkWood, { x: 0.6, y: 0.15, z: 1.2 });
            for (const dx of [-0.2, 0.15]) k.box(0.32, 0.55, 0.02, 0xc8553d, { x: 0.6 + dx, y: 0.3, z: 1.2, ry: 0.2 });
        },
        citadelStone(k) {
            k.box(3.0, 0.75, 0.8, 0xa9b0a8, {});
            for (const x of [-0.75, 0, 0.75]) {
                k.box(0.4, 0.42, 0.04, C.ink, { x, z: 0.41 });
                k.cyl(0.2, 0.2, 0.04, C.ink, { x, y: 0.42, z: 0.41, rx: Math.PI / 2, mid: true }, 10);
            }
            for (let i = 0; i < 6; i += 1) k.box(0.5, 0.02, 0.81, C.rock2, { x: -1.25 + i * 0.5, y: 0.25 + (i % 2) * 0.25 });
            k.box(3.1, 0.08, 0.9, C.rock2, { y: 0.75 });
            tree(k, -1.2, -0.9, 0.6); tree(k, 1.3, -0.8, 0.7);
        },
        beach(k) {
            k.box(2.6, 0.04, 1.4, C.sand, { z: -0.2 });
            k.box(2.6, 0.03, 0.8, 0x7fd3f0, { z: 0.85 });
            for (let i = 0; i < 3; i += 1) k.box(2.4, 0.04, 0.07, C.white, { y: 0.02, z: 0.6 + i * 0.25 });
            const um = [C.red, C.blue, C.orange];
            for (let i = 0; i < 3; i += 1) {
                const x = -0.9 + i * 0.85;
                k.cyl(0.02, 0.02, 0.6, C.white, { x, z: -0.1 });
                k.cone(0.42, 0.22, um[i], { x, y: 0.55, z: -0.1 }, 8);
                k.box(0.4, 0.06, 0.18, C.white, { x: x + 0.2, y: 0.04, z: 0.15 });
            }
            tree(k, -1.1, -0.7, 0.8, 'palm'); tree(k, 1.1, -0.7, 0.7, 'palm');
        },
        orchard(k, o) {
            k.box(2.4, 0.04, 1.8, C.grass, {});
            for (let r = 0; r < 3; r += 1) for (let c = 0; c < 4; c += 1) tree(k, -0.9 + c * 0.6, -0.6 + r * 0.6, 0.65, 'fruit');
            k.box(0.35, 0.18, 0.25, C.wood, { x: 1.0, z: 0.95 });
            k.ball(0.08, o.fruit || C.sun, { x: 0.95, y: 0.24, z: 0.95 });
            person(k, 0.6, 0.95, C.red);
        },
        waterfall(k) {
            k.box(2.8, 0.05, 1.0, C.water, { y: 0.01, z: 0.8 });
            k.box(2.8, 1.5, 0.9, C.leaf2, { z: -0.6 });
            k.box(2.0, 0.8, 0.5, C.leaf, { z: 0.0 });
            for (const [x, w, h, z] of [[-0.9, 0.5, 0.8, 0.27], [-0.1, 0.4, 0.8, 0.27], [0.7, 0.55, 0.8, 0.27], [-0.5, 0.45, 0.7, -0.13], [0.4, 0.5, 0.7, -0.13]]) {
                k.box(w, h, 0.04, 0xe6f7ff, { x, y: z < 0 ? 0.8 : 0, z });
            }
            for (const x of [-1.2, -0.4, 0.5, 1.2]) tree(k, x, -0.75, 0.6, 'round', 1.5);
            k.box(0.5, 0.05, 0.22, 0xc9b36a, { x: 0.8, y: 0.05, z: 0.9 });
            person(k, 0.8, 0.9, C.orange, true, 0.08, 0.8);
        },
        cave(k) {
            rocks(k, [[0, -0.2, 1.2, 1.4], [-1.0, 0.1, 0.8, 1.0], [1.0, 0.0, 0.85, 1.1]], C.rock);
            k.ball(0.9, C.leaf2, { y: 1.35, z: -0.3, sy: 0.4 });
            k.cyl(0.42, 0.42, 0.1, 0x1c2433, { y: 0.35, z: 0.86, rx: Math.PI / 2 - 0.15, mid: true, sy: 1 }, 10);
            k.box(0.6, 0.05, 1.2, C.water, { y: 0.02, z: 1.3 });
            boat(k, 0.05, 1.4, 0.7, C.wood, Math.PI / 2, 0.04);
        },
        flagTower(k) {
            k.cone(1.4, 1.1, C.leaf2, {}, 8);
            k.cyl(0.45, 0.5, 0.25, C.cream, { y: 1.05 }, 8);
            k.cyl(0.18, 0.22, 1.0, C.cream, { y: 1.3 }, 8);
            k.cyl(0.3, 0.3, 0.08, C.white, { y: 2.3 }, 8);
            flag(k, 0, 2.38, 0, 1.2, 1.5);
            for (const [x, z] of [[-0.9, 0.6], [0.9, 0.5]]) tree(k, x, z, 0.5, 'pine', 0.3);
        },
        pass(k) {
            mountain(k, -0.9, -0.2, 1.1, 2.6, C.leaf2, C.rock, 6);
            mountain(k, 1.0, -0.1, 1.1, 2.4, C.leaf2, C.rock, 6);
            k.box(0.35, 0.05, 2.6, 0x2ec4a0, { y: 0.01, x: 0.05 });
            for (let i = 0; i < 5; i += 1) k.box(0.6, 0.04, 0.08, C.stone, { x: -1.0 + (i % 2) * 0.2, y: 0.4 + i * 0.36, z: 0.75 - i * 0.18, ry: i % 2 ? 0.5 : -0.5 });
            k.box(0.5, 0.3, 0.06, C.sun, { x: -0.3, y: 0.1, z: 1.2 });
        },
        terraces(k) {
            const greens = [0xb7d65a, 0x8fc24f, 0xd7d36a, 0x9fcc58];
            for (let i = 0; i < 6; i += 1) k.cyl(1.7 - i * 0.26, 1.75 - i * 0.26, 0.22, greens[i % 4], { y: i * 0.22 }, 9);
            for (let i = 0; i < 5; i += 1) k.torus(1.7 - i * 0.26, 0.03, 0x5aa2d6, { y: (i + 1) * 0.22, rx: Math.PI / 2 }, Math.PI * 1.4, 14);
            house(k, 1.6, 0.9, 0.5, 0.4, 0.3, C.wood, 0xc89a5a, -0.4);
            tree(k, 0, 0, 0.6, 'pine', 1.32);
        },
        teaHills(k) {
            for (const [x, z, r] of [[-0.7, 0, 1.0], [0.8, -0.3, 0.9], [0.3, 0.8, 0.7]]) {
                k.ball(r, C.grass, { x, y: 0, z, sy: 0.55 }, 1);
                for (let i = 0; i < 3; i += 1) k.torus(r * (0.85 - i * 0.25), 0.07, C.dark, { x, y: 0.12 + i * r * 0.17, z, rx: Math.PI / 2 }, Math.PI * 2, 12);
            }
            person(k, 0.2, 0.15, C.blue, true, 0.2);
            k.box(0.14, 0.12, 0.12, C.wood, { x: 0.35, y: 0.2, z: 0.15 });
        },
        lakeIslands(k) {
            water(k, 1.6, 0, 0, 1.2, 0.9);
            for (const [x, z, r] of [[-0.6, -0.2, 0.35], [0.4, 0.3, 0.3], [0.8, -0.4, 0.25], [-0.2, 0.5, 0.2]]) {
                k.ball(r, C.leaf, { x, y: 0, z, sy: 0.6 });
                tree(k, x, z, r * 1.4, 'round', r * 0.3);
            }
            boat(k, 0.0, -0.6, 0.6, C.white, 0.3, 0.04);
        },
        temple(k) {
            for (let i = 0; i < 4; i += 1) k.box(1.8 - i * 0.3, 0.2, 1.8 - i * 0.3, C.leaf2, { y: i * 0.2 });
            k.box(0.4, 0.8, 0.9, C.stone, { z: 0.55, y: 0, rx: -0.45 });
            k.box(0.8, 0.4, 0.5, C.red, { y: 0.8 });
            k.pagodaRoof(1.0, 0.7, 0.3, C.tile, { y: 1.2 });
            k.box(0.9, 0.5, 0.08, C.red, { y: 0, z: 1.3 });
            k.pagodaRoof(1.0, 0.3, 0.15, C.tile, { y: 0.5, z: 1.3 });
            tree(k, -1.1, -0.6, 0.7, 'pine'); tree(k, 1.1, -0.5, 0.7, 'pine'); tree(k, 1.0, 0.8, 0.5);
        },
        dam(k) {
            k.box(3.0, 0.08, 1.4, C.water, { z: -0.7, y: 0.45 });
            k.box(3.0, 0.6, 0.35, C.stone, {});
            k.box(3.0, 0.05, 1.1, C.water, { z: 0.8 });
            for (const x of [-0.5, 0, 0.5]) k.box(0.22, 0.5, 0.25, 0xe6f7ff, { x, y: 0.05, z: 0.3, rx: -0.5 });
            for (const [x, z] of [[-1.2, 1.2], [1.3, 1.1]]) {
                k.cone(0.2, 1.2, C.steel, { x, z }, 4);
                k.box(0.6, 0.03, 0.03, C.steel, { x, y: 0.95, z });
            }
            mountain(k, -1.6, -0.6, 0.6, 1.2, C.leaf2, C.leaf2, 6);
        },
        pagoda(k) {
            k.box(2.2, 0.08, 1.8, C.stone, {});
            k.box(1.2, 0.4, 0.7, C.cream, { x: -0.4, y: 0.08, z: 0.2 });
            k.pagodaRoof(1.4, 0.9, 0.35, C.tile, { x: -0.4, y: 0.48, z: 0.2 });
            let y = 0.08;
            let w = 0.5;
            for (let i = 0; i < 3; i += 1) {
                k.box(w, 0.42, w, C.brick, { x: 0.75, y, z: -0.35 });
                k.pagodaRoof(w + 0.2, w + 0.2, 0.12, C.tile, { x: 0.75, y: y + 0.42, z: -0.35 });
                y += 0.54;
                w *= 0.82;
            }
            k.cone(0.07, 0.3, C.gold, { x: 0.75, y, z: -0.35 }, 6);
            tree(k, -1.2, -0.6, 0.6); tree(k, 1.2, 0.6, 0.5, 'fruit');
        },
        quanHoBoat(k) {
            pond(k, 2.8, 1.6);
            boat(k, 0, 0.1, 1.4, C.red, 0, 0.04);
            for (const [x, shirt] of [[-0.3, C.orange], [0.05, C.blue], [0.4, C.pink]]) {
                k.cyl(0.07, 0.1, 0.3, shirt, { x, y: 0.22, z: 0.1 }, 6);
                k.ball(0.08, C.skin, { x, y: 0.6, z: 0.1 });
                k.cyl(0.2, 0.2, 0.03, C.black, { x, y: 0.67, z: 0.1 }, 10);
            }
            k.box(0.9, 0.5, 0.08, C.red, { x: 0.2, y: 0, z: -0.9 });
            k.pagodaRoof(1.0, 0.4, 0.2, C.tile, { x: 0.2, y: 0.5, z: -0.9 });
            tree(k, -1.2, -0.8, 0.6);
        },
        riceField(k) {
            const greens = [0x9bd36a, 0xc8e27a, 0xe3cf63, 0x7fc35a];
            for (let r = 0; r < 3; r += 1) for (let c = 0; c < 4; c += 1) k.box(0.62, 0.06, 0.55, greens[(r + c) % 4], { x: -0.99 + c * 0.66, z: -0.6 + r * 0.6 });
            // Trâu và bác nông dân đội nón lá.
            k.box(0.45, 0.2, 0.22, 0x5d6470, { x: 0.4, y: 0.14, z: 0.1 });
            k.box(0.16, 0.14, 0.14, 0x5d6470, { x: 0.68, y: 0.22, z: 0.1 });
            k.torus(0.1, 0.02, 0xe8e0d0, { x: 0.72, y: 0.4, z: 0.1, rx: Math.PI / 2 }, Math.PI, 6);
            for (const lx of [-0.15, 0.15]) for (const lz of [-0.07, 0.07]) k.box(0.05, 0.14, 0.05, 0x5d6470, { x: 0.4 + lx, y: 0.04, z: 0.1 + lz });
            person(k, -0.5, 0.3, C.white, true, 0.04);
        },
        karstRiver(k) {
            k.box(3.2, 0.05, 1.2, C.water, { y: 0.01, z: 0.4 });
            for (const [x, z, r, h] of [[-1.2, -0.5, 0.6, 1.8], [0.0, -0.7, 0.7, 2.2], [1.2, -0.4, 0.55, 1.6], [-0.4, 1.3, 0.4, 1.1], [1.1, 1.3, 0.35, 0.9]]) {
                k.cone(r, h, C.leaf2, { x, z }, 6);
                k.cone(r * 0.6, h * 0.5, C.rock, { x: x + 0.1, z: z + 0.1 }, 5);
            }
            for (const [x, z] of [[-0.6, 0.35], [0.5, 0.5]]) {
                boat(k, x, z, 0.8, 0xb8864b, 0.1, 0.03);
                person(k, x + 0.2, z, C.red, true, 0.12, 0.8);
            }
            k.box(0.8, 0.6, 0.6, C.rock2, { x: 1.5, z: 0.2 });
            k.box(0.4, 0.3, 0.05, 0x1c2433, { x: 1.4, z: 0.51 });
        },
        flagBridge(k) {
            k.box(3.4, 0.05, 1.2, C.water, { y: 0.01 });
            k.box(3.0, 0.1, 0.5, 0x6fa8dc, { y: 0.35 });
            for (let i = 0; i < 6; i += 1) {
                const x = -1.25 + i * 0.5;
                k.box(0.04, 0.3, 0.04, 0x3d7fc4, { x, y: 0.45, z: 0.24 });
                k.box(0.04, 0.3, 0.04, 0x3d7fc4, { x, y: 0.45, z: -0.24 });
            }
            k.box(3.0, 0.04, 0.04, 0x3d7fc4, { y: 0.75, z: 0.24 });
            k.box(3.0, 0.04, 0.04, 0x3d7fc4, { y: 0.75, z: -0.24 });
            for (const x of [-1.0, 0, 1.0]) k.box(0.14, 0.35, 0.14, C.stone, { x });
            flag(k, -1.4, 0, -0.9, 0.9, 2.0);
        },
        islandFarm(k) {
            k.cyl(1.4, 1.6, 0.5, C.sand, { sz: 0.8 }, 9);
            k.ball(1.25, C.grass, { y: 0.5, sy: 0.25, sz: 0.75 }, 1);
            k.cone(0.65, 0.8, 0x8a6f5a, { x: -0.4, y: 0.6, z: -0.2 }, 8);
            k.cyl(0.25, 0.25, 0.05, 0x5e4b3c, { x: -0.4, y: 1.36, z: -0.2 }, 8);
            for (let i = 0; i < 4; i += 1) k.box(0.7, 0.06, 0.1, 0x3f9a52, { x: 0.5, y: 0.75, z: -0.2 + i * 0.2 });
            boat(k, 1.4, 0.9, 0.7, C.blue, 0.4, 0.3);
        },
        nhaRong(k) {
            k.box(1.8, 0.04, 1.6, C.grass, {});
            for (const x of [-0.3, 0.3]) for (const z of [-0.25, 0.25]) k.cyl(0.04, 0.04, 0.5, C.darkWood, { x, z }, 5);
            k.box(0.8, 0.3, 0.6, C.wood, { y: 0.5 });
            k.prism(0.9, 2.0, 0.7, 0x8b5a2b, { y: 0.8, sz: 1 });
            k.box(0.2, 0.04, 0.5, C.darkWood, { y: 0.25, z: 0.5, rx: 0.8 });
            k.cyl(0.18, 0.18, 0.12, C.gold, { x: 0.8, y: 0.3, z: 0.5, rx: Math.PI / 2, mid: true }, 10);
            tree(k, -1.0, -0.5, 0.6); tree(k, 1.0, -0.5, 0.6);
        },
        chamTowers(k) {
            k.ball(1.3, C.grass, { y: -0.2, sy: 0.3 }, 1);
            chamTower(k, -0.45, 0, 1.05);
            chamTower(k, 0.5, 0.05, 0.85);
            tree(k, 1.3, 0.6, 0.5); tree(k, -1.3, 0.5, 0.5);
        },
        lakeRound(k) {
            water(k, 1.35, 0, 0, 1, 1, 0x3aa5e0);
            for (let i = 0; i < 9; i += 1) {
                const a = (i / 9) * Math.PI * 2;
                if (a > 1.2 && a < 1.9) continue;
                tree(k, Math.cos(a) * 1.65, -Math.sin(a) * 1.4, 0.65, 'pine');
            }
            for (let i = 0; i < 4; i += 1) k.box(0.5, 0.06, 0.25, C.stone, { x: 0.25, y: 0, z: 1.35 + i * 0.12, ry: 0.2 });
        },
        coffee(k) {
            k.box(2.6, 0.04, 1.8, 0xb5794c, {});
            for (let r = 0; r < 3; r += 1) for (let c = 0; c < 5; c += 1) {
                const x = -1.0 + c * 0.45;
                const z = -0.6 + r * 0.42;
                k.ball(0.18, C.dark, { x, y: 0.18, z });
                k.ball(0.04, C.red, { x: x + 0.12, y: 0.24, z: z + 0.1 });
            }
            // Nhà dài Ê Đê.
            k.box(1.4, 0.22, 0.4, C.wood, { x: 0.3, y: 0.18, z: 0.75 });
            for (const x of [-0.3, 0.3, 0.9]) k.cyl(0.03, 0.03, 0.18, C.darkWood, { x, z: 0.75 }, 5);
            k.prism(0.55, 0.35, 1.5, 0xc89a5a, { x: 0.3, y: 0.4, z: 0.75, ry: Math.PI / 2 });
        },
        basalt(k) {
            k.box(3.0, 0.05, 1.0, 0x6cc6ee, { z: 0.8 });
            for (let i = 0; i < 26; i += 1) {
                const x = -1.2 + (i % 7) * 0.38 + ((Math.floor(i / 7) % 2) * 0.19);
                const z = -0.6 + Math.floor(i / 7) * 0.33;
                const h = 0.35 + ((i * 37) % 11) / 11 * 0.7 - Math.floor(i / 7) * 0.1;
                k.cyl(0.19, 0.19, h, i % 3 ? 0x4b5260 : 0x5c6472, { x, z }, 6);
            }
        },
        elephant(k) {
            k.box(2.2, 0.04, 1.6, C.grass, {});
            const g = 0x8c95a3;
            k.ball(0.55, g, { x: 0, y: 0.85, z: 0, sx: 1.25, sz: 0.85 }, 1);
            for (const x of [-0.35, 0.35]) for (const z of [-0.22, 0.22]) k.cyl(0.13, 0.14, 0.6, g, { x, z }, 7);
            k.ball(0.36, g, { x: 0.72, y: 1.05, z: 0 }, 1);
            k.ball(0.28, 0x9aa3b1, { x: 0.62, y: 1.08, z: 0.33, sx: 0.4, sz: 1 });
            k.ball(0.28, 0x9aa3b1, { x: 0.62, y: 1.08, z: -0.33, sx: 0.4, sz: 1 });
            k.cyl(0.08, 0.11, 0.55, g, { x: 0.98, y: 0.5, z: 0, rz: 0.15 }, 6);
            k.ball(0.05, C.ink, { x: 0.98, y: 1.15, z: 0.17 });
            k.ball(0.05, C.ink, { x: 0.98, y: 1.15, z: -0.17 });
            k.cone(0.04, 0.22, C.white, { x: 0.98, y: 0.9, z: 0.12, rz: -1.6, mid: true }, 5);
            k.box(0.5, 0.08, 0.6, C.red, { x: -0.05, y: 1.33 });
            k.box(0.45, 0.12, 0.02, C.sun, { x: -0.05, y: 1.2, z: 0.31 });
            tree(k, -1.0, -0.6, 0.7); tree(k, 1.0, -0.7, 0.6);
        },
        chamTower(k) {
            k.ball(1.4, C.grass, { y: -0.25, sy: 0.32 }, 1);
            chamTower(k, 0, -0.1, 1.25);
            chamTower(k, 0.9, 0.3, 0.6);
            chamTower(k, -0.85, 0.35, 0.55);
            for (let i = 0; i < 4; i += 1) k.cyl(0.05, 0.05, 0.5, C.brick, { x: -0.6 + i * 0.4, z: 1.0 }, 6);
        },
        station(k) {
            k.box(2.4, 0.5, 0.7, 0xf5e6b8, { z: -0.2 });
            for (const x of [-0.75, 0, 0.75]) {
                k.prism(0.6, 0.75, 0.72, 0xc0533a, { x, y: 0.5, z: -0.2 });
                k.box(0.22, 0.28, 0.02, x === 0 ? C.blue : 0xf4a261, { x, y: 0.62, z: 0.17 });
            }
            for (let i = 0; i < 5; i += 1) k.box(0.14, 0.2, 0.02, C.glass, { x: -1.0 + i * 0.5, y: 0.15, z: 0.16 });
            k.box(3.0, 0.03, 0.4, 0x6b6b6b, { z: 0.8 });
            // Đầu máy hơi nước và toa tàu.
            k.box(0.6, 0.3, 0.3, C.black, { x: -0.6, y: 0.04, z: 0.8 });
            k.cyl(0.13, 0.13, 0.4, C.black, { x: -0.75, y: 0.32, z: 0.8, rz: Math.PI / 2, mid: true }, 8);
            k.box(0.05, 0.2, 0.05, C.black, { x: -0.85, y: 0.34, z: 0.8 });
            k.box(0.7, 0.3, 0.3, 0xb02a2a, { x: 0.15, y: 0.04, z: 0.8 });
            k.box(0.7, 0.3, 0.3, 0x2a7a4a, { x: 0.95, y: 0.04, z: 0.8 });
            tree(k, -1.4, -0.7, 0.8, 'pine'); tree(k, 1.4, -0.7, 0.8, 'pine'); tree(k, 1.55, 0.2, 0.6, 'pine');
        },
        dunes(k) {
            for (const [x, z, r, c] of [[-0.6, -0.2, 1.0, 0xf0b464], [0.6, -0.5, 0.9, 0xf3c37a], [0.3, 0.6, 0.7, 0xe9a75a]]) k.ball(r, c, { x, y: 0, z, sy: 0.45 }, 1);
            k.box(3.0, 0.04, 0.6, 0x7fd3f0, { z: 1.3 });
            for (const x of [-1.0, -0.6]) k.ball(0.18, 0x4f6fa8, { x, y: 0.05, z: 1.3, sy: 0.5 });
            k.box(0.3, 0.03, 0.15, C.red, { x: 0.4, y: 0.45, z: 0.1, rx: 0.3 });
        },
        forest(k) {
            for (let i = 0; i < 12; i += 1) {
                const a = i * 2.4;
                const r = 0.4 + (i % 4) * 0.33;
                tree(k, Math.cos(a) * r, Math.sin(a) * r * 0.8, 0.75 + (i % 3) * 0.15, i % 3 === 0 ? 'pine' : 'round');
            }
            // Con nai.
            const d = 0xb97a45;
            k.box(0.4, 0.18, 0.16, d, { x: 0.5, y: 0.28, z: 1.15 });
            for (const lx of [-0.14, 0.14]) for (const lz of [-0.05, 0.05]) k.box(0.04, 0.28, 0.04, d, { x: 0.5 + lx, z: 1.15 + lz });
            k.box(0.08, 0.22, 0.08, d, { x: 0.74, y: 0.4, z: 1.15, rz: -0.3 });
            k.box(0.14, 0.1, 0.1, d, { x: 0.82, y: 0.58, z: 1.15 });
            k.box(0.02, 0.18, 0.12, C.darkWood, { x: 0.78, y: 0.66, z: 1.15, rz: 0.3 });
            k.box(0.5, 0.3, 0.04, C.wood, { x: -0.6, y: 0.2, z: 1.2 });
            k.box(0.04, 0.25, 0.04, C.darkWood, { x: -0.6, z: 1.2 });
        },
        mountainCable(k) {
            mountain(k, 0, -0.3, 1.5, 2.6, C.leaf2, C.leaf, 7);
            k.ball(0.12, C.white, { x: 0.05, y: 2.72, z: -0.3 });
            k.cyl(0.1, 0.14, 0.22, C.white, { x: 0.05, y: 2.5, z: -0.3 }, 6);
            const len = Math.hypot(1.9, 2.3);
            k.box(0.03, len, 0.03, C.ink, { x: 0.95, y: 1.3, z: 0.6, rz: Math.atan2(1.9, 2.3), mid: true });
            k.box(0.2, 0.2, 0.18, C.orange, { x: 1.2, y: 1.0, z: 0.6, mid: true });
            k.box(0.2, 0.2, 0.18, C.blue, { x: 0.55, y: 1.75, z: 0.6, mid: true });
            house(k, -1.3, 0.9, 0.6, 0.45, 0.32, C.gold, C.tile);
        },
        caoDai(k) {
            k.box(2.6, 0.08, 1.6, C.stone, {});
            k.box(1.6, 0.6, 0.8, 0xfbe7a1, { x: -0.25, y: 0.08 });
            k.prism(0.85, 0.3, 1.65, 0xd9534f, { x: -0.25, y: 0.68, ry: Math.PI / 2 });
            for (const z of [-0.3, 0.3]) {
                k.box(0.32, 1.25, 0.32, 0xfbe7a1, { x: 0.75, y: 0.08, z });
                k.box(0.36, 0.1, 0.36, C.blue, { x: 0.75, y: 1.33, z });
                k.pagodaRoof(0.36, 0.36, 0.3, 0xd9534f, { x: 0.75, y: 1.43, z });
            }
            for (let i = 0; i < 4; i += 1) k.box(0.14, 0.2, 0.02, C.blue, { x: -0.85 + i * 0.4, y: 0.35, z: 0.41 });
            k.box(0.05, 0.25, 0.3, C.pink, { x: 0.93, y: 0.6 });
            tree(k, -1.2, 0.6, 0.5); tree(k, 1.2, -0.6, 0.5);
        },
        coconut(k) {
            k.box(2.6, 0.05, 0.5, C.water, { y: 0.01, z: 0.8 });
            for (const [x, z, s] of [[-1.0, -0.3, 0.85], [-0.3, -0.6, 1.0], [0.5, -0.3, 0.9], [1.1, -0.7, 0.8], [0.1, 0.2, 0.75]]) tree(k, x, z, s, 'palm');
            boat(k, -0.4, 0.82, 0.8, C.wood, 0, 0.03);
            k.ball(0.1, 0x7a5230, { x: 0.8, y: 0.08, z: 0.3 }); k.ball(0.1, 0x6fae3f, { x: 0.95, y: 0.08, z: 0.35 });
        },
        pottery(k) {
            for (const [x, z, r] of [[-0.6, -0.2, 0.6], [0.6, -0.3, 0.5]]) {
                k.ball(r, C.brick, { x, y: 0, z, sy: 0.75 }, 1);
                k.cyl(0.09, 0.11, 0.55, C.brick, { x: x + r * 0.3, y: r * 0.5, z: z - r * 0.4 }, 6);
                k.box(0.22, 0.26, 0.02, 0x3b2214, { x, y: 0, z: z + r * 0.98 });
            }
            for (let i = 0; i < 6; i += 1) {
                const x = -0.9 + i * 0.36;
                k.ball(0.12, 0xc85a32, { x, y: 0.12, z: 0.85, sy: 1.1 });
                k.cyl(0.05, 0.06, 0.06, 0xc85a32, { x, y: 0.23, z: 0.85 }, 6);
            }
            k.box(2.6, 0.05, 0.4, C.water, { y: 0.01, z: 1.35 });
        },
        lotusPond(k) {
            pond(k, 2.8, 1.8);
            for (let i = 0; i < 14; i += 1) {
                const x = -1.15 + (i % 5) * 0.55 + ((i * 13) % 7) * 0.03;
                const z = -0.65 + Math.floor(i / 5) * 0.55;
                k.cyl(0.15, 0.15, 0.02, 0x3f9a52, { x, y: 0.05, z }, 8);
                if (i % 2 === 0) {
                    k.cyl(0.015, 0.015, 0.25, 0x3f9a52, { x: x + 0.04, y: 0.05, z });
                    k.cone(0.09, 0.15, 0xf06fa3, { x: x + 0.04, y: 0.27, z }, 6);
                }
            }
            k.box(0.25, 0.04, 1.9, C.wood, { x: 1.2, y: 0.12 });
            person(k, 1.2, 0.6, C.white, true, 0.14);
        },
        cranes(k) {
            pond(k, 2.8, 1.8);
            for (let i = 0; i < 10; i += 1) k.cone(0.06, 0.45, 0xa8c66c, { x: -1.2 + (i % 5) * 0.12, z: -0.8 + Math.floor(i / 5) * 0.15 }, 4);
            for (const [x, z, ry] of [[-0.2, 0.1, 0.3], [0.6, -0.2, -0.4], [0.3, 0.6, 1.0]]) {
                for (const dz of [-0.05, 0.05]) k.box(0.025, 0.45, 0.025, C.ink, { x, z: z + dz });
                k.ball(0.17, 0xb7bec9, { x, y: 0.58, z, sx: 1.5 });
                k.box(0.04, 0.35, 0.04, 0xb7bec9, { x: x + Math.cos(ry) * 0.2, y: 0.62, z: z - Math.sin(ry) * 0.2 });
                k.ball(0.07, C.red, { x: x + Math.cos(ry) * 0.22, y: 0.98, z: z - Math.sin(ry) * 0.22 });
                k.cone(0.025, 0.16, C.ink, { x: x + Math.cos(ry) * 0.33, y: 0.98, z: z - Math.sin(ry) * 0.33, rz: -Math.PI / 2, ry, mid: true }, 4);
            }
        },
        cajuput(k) {
            k.box(2.8, 0.05, 2.0, 0x8fd16b, { y: 0.01 });
            for (let i = 0; i < 14; i += 1) {
                const x = -1.15 + (i % 5) * 0.55 + (Math.floor(i / 5) % 2) * 0.2;
                const z = -0.8 + Math.floor(i / 5) * 0.6;
                k.cyl(0.035, 0.05, 0.9, 0xe9e1d2, { x, z }, 5);
                k.ball(0.3, i % 2 ? C.leaf : 0x7cc66a, { x, y: 1.0, z, sy: 0.8 });
            }
            k.box(0.4, 0.05, 2.0, C.water, { x: 0.05, y: 0.02 });
            boat(k, 0.05, 0.4, 0.6, C.wood, Math.PI / 2, 0.04);
        },
        palmIsland(k) {
            k.box(2.2, 0.04, 1.4, C.sand, {});
            for (const [x, z, s] of [[-0.8, -0.3, 0.9], [-0.2, -0.5, 1.0], [0.6, -0.2, 0.85]]) tree(k, x, z, s, 'palm');
            k.box(0.25, 0.04, 1.4, C.wood, { x: 0.9, y: 0.12, z: 0.9 });
            for (let i = 0; i < 4; i += 1) k.cyl(0.03, 0.03, 0.15, C.darkWood, { x: 0.9, z: 0.4 + i * 0.35 }, 5);
            boat(k, 1.3, 1.4, 0.7, C.blue, 0.3, 0.02);
            k.cyl(0.1, 0.13, 0.18, 0xf5f0e0, { x: 0.2, y: 0.04, z: 0.45 }, 8);
        },
        capeMonument(k) {
            k.box(2.4, 0.06, 1.6, C.stone, {});
            // Biểu tượng con tàu hướng ra biển.
            const s = new THREE.Shape([new THREE.Vector2(-0.9, 0), new THREE.Vector2(0.9, 0), new THREE.Vector2(1.2, 0.9), new THREE.Vector2(0.2, 0.55), new THREE.Vector2(-0.9, 0.6)]);
            k.shape(s, 0.3, C.white, { y: 0.06, z: -0.2 });
            k.box(1.1, 0.04, 0.32, C.blue, { x: -0.1, y: 0.35, z: -0.2 });
            // Cột mốc toạ độ GPS 0001.
            k.cyl(0.12, 0.15, 0.7, 0xe9e1d2, { x: -0.8, y: 0.06, z: 0.55 }, 8);
            k.cone(0.13, 0.15, C.red, { x: -0.8, y: 0.76, z: 0.55 }, 8);
            for (const [x, z] of [[0.9, 0.6], [1.1, -0.6], [-1.15, -0.5]]) {
                for (let i = 0; i < 3; i += 1) k.box(0.03, 0.25, 0.03, C.darkWood, { x: x + (i - 1) * 0.08, z, rz: (i - 1) * 0.35 });
                k.ball(0.28, C.leaf2, { x, y: 0.45, z, sy: 0.8 });
            }
            flag(k, 0.2, 0.06, 0.6, 0.6, 1.3);
        },
        windFarm(k, o, spin) {
            k.box(3.2, 0.04, 1.8, 0x7fd3f0, { z: 0.3 });
            for (const [x, z] of [[-1.0, -0.3], [0.2, 0.2], [1.2, -0.4]]) {
                k.cyl(0.05, 0.08, 2.0, C.white, { x, z }, 8);
                k.box(0.12, 0.12, 0.24, C.white, { x, y: 2.0, z: z - 0.02 });
                spin.push({ x, y: 2.06, z: z + 0.12 });
            }
            tree(k, -1.4, 0.8, 0.5); tree(k, 1.5, 0.8, 0.45);
        },
        marker(k) {
            k.cyl(1.0, 1.15, 0.25, C.sand, {}, 10);
            k.box(0.4, 0.55, 0.12, 0xd9d4c7, { y: 0.25 });
            k.box(0.3, 0.06, 0.02, C.red, { y: 0.62, z: 0.07 });
            k.box(0.28, 0.25, 0.02, 0xb8b2a2, { y: 0.32, z: 0.07 });
            flag(k, 0.55, 0.25, -0.1, 0.6, 1.4);
            tree(k, -0.55, -0.35, 0.7, 'palm', 0.25);
        },
    };

    // Ba cánh quạt gió (quay quanh trục z).
    const blades = () => {
        const k = new Kit();
        k.ball(0.07, C.white, {});
        for (let i = 0; i < 3; i += 1) {
            const a = (i / 3) * Math.PI * 2;
            k.box(0.08, 0.75, 0.02, C.white, { x: Math.sin(a) * 0.38, y: Math.cos(a) * 0.38, rz: -a, mid: true });
        }
        return k.build();
    };

    // ---------- Xe máy và tàu của người chơi ----------
    const bike = () => {
        const k = new Kit();
        // Xe tay ga màu cam, người lái áo xanh đội mũ bảo hiểm vàng. Hướng chạy: +x.
        for (const x of [-0.42, 0.42]) {
            k.torus(0.17, 0.07, C.ink, { x, y: 0.2, rz: 0 }, Math.PI * 2, 10);
            k.cyl(0.07, 0.07, 0.1, C.steel, { x, y: 0.2, rx: Math.PI / 2, mid: true }, 8);
        }
        k.box(0.7, 0.16, 0.32, C.orange, { y: 0.28 });
        k.box(0.42, 0.24, 0.34, C.orange, { x: -0.2, y: 0.36 });
        k.box(0.32, 0.08, 0.3, C.ink, { x: -0.2, y: 0.6 });
        k.box(0.12, 0.5, 0.3, C.orange, { x: 0.3, y: 0.28, rz: 0.25 });
        k.box(0.05, 0.05, 0.5, C.ink, { x: 0.38, y: 0.8, mid: true });
        k.ball(0.07, C.sun, { x: 0.43, y: 0.62 });
        k.box(0.2, 0.16, 0.34, C.red, { x: -0.52, y: 0.45 });
        // Người lái.
        k.box(0.2, 0.36, 0.28, C.blue, { x: -0.12, y: 0.66, rz: -0.15 });
        k.box(0.36, 0.1, 0.1, C.blue, { x: 0.1, y: 0.86, z: 0.12, rz: -0.35, mid: true });
        k.box(0.36, 0.1, 0.1, C.blue, { x: 0.1, y: 0.86, z: -0.12, rz: -0.35, mid: true });
        k.box(0.3, 0.1, 0.1, C.ink, { x: 0.05, y: 0.58, z: 0.1 });
        k.box(0.3, 0.1, 0.1, C.ink, { x: 0.05, y: 0.58, z: -0.1 });
        k.ball(0.15, C.skin, { x: -0.06, y: 1.12 }, 1);
        k.ball(0.18, C.sun, { x: -0.09, y: 1.16, sy: 0.85 }, 1);
        k.box(0.1, 0.06, 0.2, C.ink, { x: 0.06, y: 1.1, mid: true });
        return k.build();
    };
    const ship = () => {
        const k = new Kit();
        k.box(1.8, 0.3, 0.7, C.white, { y: 0 });
        k.cone(0.35, 0.5, C.white, { x: 1.15, y: 0.15, rz: -Math.PI / 2, mid: true }, 4);
        k.box(1.9, 0.08, 0.72, C.blue, { y: 0.02 });
        k.box(0.6, 0.35, 0.5, C.white, { x: -0.4, y: 0.3 });
        k.box(0.62, 0.08, 0.52, C.blue, { x: -0.4, y: 0.65 });
        flag(k, -0.75, 0.3, 0, 0.42, 0.9, Math.PI);
        return k.build();
    };

    return {
        C, Kit, flag, tree,
        kinds: Object.keys(B),
        // Trả về { geo, spin: [{x,y,z}] } cho một nơi nổi tiếng.
        landmark(kind, opts = {}) {
            const k = new Kit();
            const spin = [];
            (B[kind] || B.village)(k, opts, spin);
            return { geo: k.build(), spin };
        },
        blades, bike, ship,
    };
};
