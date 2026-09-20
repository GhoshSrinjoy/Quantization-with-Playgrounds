/* Q is an original procedural character. No downloaded model or texture assets. */
(() => {
  const host = document.getElementById("quant-visualizer");
  const stage = document.getElementById("visualizer-stage");
  if (!host || !stage || !window.THREE) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
  } catch {
    stage.setAttribute(
      "aria-label",
      "A retro computer with glowing eyes. Use the precision buttons below to compare model weight memory.",
    );
    return; // The styled HTML character and precision controls remain usable without WebGL.
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  stage.append(renderer.domElement);
  renderer.domElement.setAttribute("aria-hidden", "true");
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(2.4, 1.4, 5.9);
  camera.lookAt(0, -0.13, 0);
  scene.add(new THREE.HemisphereLight(0xfdfbea, 0x708471, 3));
  const key = new THREE.DirectionalLight(0xfff5da, 4.5);
  key.position.set(-3, 5, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 5;
  key.shadow.camera.bottom = -5;
  key.shadow.normalBias = 0.04;
  key.shadow.bias = -0.0002;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb8d9bd, 2.5);
  rim.position.set(4, 2, -3);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffffff, 0.6);
  fill.position.set(1, 0, 7);
  scene.add(fill);

  const material = (color, roughness = 0.55, metalness = 0.08) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const shell = material(0xd0cbb8, 0.43, 0.13);
  const shellLight = material(0xe2dfcd, 0.5);
  const side = material(0x8d9c85, 0.65);
  const graphite = material(0x343c33, 0.47, 0.12);
  const black = material(0x1e2a20, 0.65);
  const orange = material(0xbd683f, 0.35, 0.15);
  const steel = material(0x7c8878, 0.28, 0.6);
  const character = new THREE.Group();
  scene.add(character);
  const head = new THREE.Group();
  head.position.y = 0.25;
  character.add(head);

  function roundedShape(width, height, radius) {
    const shape = new THREE.Shape();
    const x = -width / 2,
      y = -height / 2;
    shape.moveTo(x + radius, y);
    shape.lineTo(x + width - radius, y);
    shape.quadraticCurveTo(x + width, y, x + width, y + radius);
    shape.lineTo(x + width, y + height - radius);
    shape.quadraticCurveTo(
      x + width,
      y + height,
      x + width - radius,
      y + height,
    );
    shape.lineTo(x + radius, y + height);
    shape.quadraticCurveTo(x, y + height, x, y + height - radius);
    shape.lineTo(x, y + radius);
    shape.quadraticCurveTo(x, y, x + radius, y);
    return shape;
  }
  function roundedBox(
    width,
    height,
    depth,
    radius,
    mat,
    parent,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const bevel = Math.min(0.055, depth * 0.2);
    const geometry = new THREE.ExtrudeGeometry(
      roundedShape(width - 2 * bevel, height - 2 * bevel, radius),
      {
        depth: depth - 2 * bevel,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: bevel,
        bevelThickness: bevel,
        curveSegments: 12,
      },
    );
    geometry.translate(0, 0, -depth / 2 + bevel);
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  roundedBox(2.65, 2.09, 1.15, 0.24, side, head, 0, 0, -0.08);
  roundedBox(2.68, 2.12, 0.21, 0.24, shell, head, 0, 0, 0.5);
  roundedBox(2.49, 1.96, 0.1, 0.23, shellLight, head, 0, 0, 0.635);
  roundedBox(2.33, 1.75, 0.13, 0.19, graphite, head, 0, 0.055, 0.7);
  roundedBox(2.12, 1.49, 0.055, 0.17, black, head, 0, 0.11, 0.787);

  const uniforms = {
    uTime: { value: 0 },
    uBits: { value: 4 },
    uBlink: { value: 1 },
    uLook: { value: new THREE.Vector2() },
  };
  const screenMaterial = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 vScreen;
            void main() {
                vScreen = position.xy / vec2(2.03, 1.40) + 0.5;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
    fragmentShader: `precision mediump float;
            varying vec2 vScreen;
            uniform float uTime;
            uniform float uBits;
            uniform float uBlink;
            uniform vec2 uLook;
            float eye(vec2 uv, vec2 center) {
                vec2 p = (uv - center) / vec2(0.086, max(0.009, 0.155 * uBlink));
                return 1.0 - smoothstep(0.73, 1.0, length(p));
            }
            void main() {
                vec2 uv = vScreen;
                float resolution = uBits < 6.0 ? 58.0 : (uBits < 12.0 ? 110.0 : 260.0);
                vec2 pixel = floor(uv * resolution) / resolution;
                vec2 look = uLook * vec2(0.028, 0.04);
                float eyes = eye(pixel, vec2(0.30, 0.57) + look) + eye(pixel, vec2(0.70, 0.57) + look);
                float glow = exp(-length((uv - vec2(0.30, 0.57) - look) * vec2(1.0, 0.7)) * 13.0);
                glow += exp(-length((uv - vec2(0.70, 0.57) - look) * vec2(1.0, 0.7)) * 13.0);
                float smile = (1.0 - smoothstep(0.009, 0.018, abs(length((pixel - vec2(0.50, 0.39)) * vec2(1.0, 1.15)) - 0.075))) * step(pixel.y, 0.365);
                float scan = 0.94 + 0.06 * sin(uv.y * 720.0);
                float vignette = 1.0 - 0.6 * length((uv - 0.5) * 1.4);
                vec3 color = vec3(0.045, 0.085, 0.057) + vec3(0.20, 0.40, 0.18) * glow;
                color += vec3(0.61, 0.93, 0.52) * (eyes + smile * 0.7);
                color *= scan * vignette;
                float grain = fract(sin(dot(uv + floor(uTime * 8.0), vec2(12.9898,78.233))) * 43758.5453);
                color += grain * 0.013;
                gl_FragColor = vec4(color, 1.0);
            }`,
  });
  const screen = new THREE.Mesh(
    new THREE.ShapeGeometry(roundedShape(2.03, 1.4, 0.15), 24),
    screenMaterial,
  );
  screen.position.set(0, 0.11, 0.823);
  head.add(screen);

  // The lower bezel: a stamped nameplate, power light, and tactile switches.
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 256;
  labelCanvas.height = 64;
  const labelContext = labelCanvas.getContext("2d");
  labelContext.fillStyle = "#343c33";
  labelContext.fillRect(0, 0, 256, 64);
  labelContext.fillStyle = "#d4d8bc";
  labelContext.font = "24px monospace";
  labelContext.fillText("Q / 01", 14, 43);
  const labelTexture = new THREE.CanvasTexture(labelCanvas);
  labelTexture.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.47, 0.115),
    new THREE.MeshBasicMaterial({ map: labelTexture }),
  );
  label.position.set(-0.74, -0.704, 0.781);
  head.add(label);
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 12, 8),
    new THREE.MeshStandardMaterial({
      color: 0xb4e19b,
      emissive: 0x79cf69,
      emissiveIntensity: 1.2,
    }),
  );
  led.position.set(0.33, -0.705, 0.79);
  head.add(led);
  for (let i = 0; i < 3; i++)
    roundedBox(
      0.095,
      0.045,
      0.027,
      0.013,
      i === 2 ? orange : steel,
      head,
      0.5 + i * 0.18,
      -0.705,
      0.79,
    );
  for (let i = 0; i < 7; i++) {
    const vent = roundedBox(
      0.3,
      0.037,
      0.035,
      0.012,
      black,
      head,
      1.307,
      -0.2 + i * 0.092,
      -0.07,
    );
    vent.rotation.y = Math.PI / 2;
  }
  for (const x of [-1.12, 1.12]) {
    for (const y of [-0.89, 0.89]) {
      const screw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, 0.009, 12),
        steel,
      );
      screw.rotation.x = Math.PI / 2;
      screw.position.set(x, y, 0.698);
      head.add(screw);
    }
  }
  // A small articulated neck and a weighted circular foot.
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.34, 0.47, 32),
    steel,
  );
  neck.position.set(0, -1.0, -0.08);
  neck.castShadow = true;
  character.add(neck);
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.29, 0.025, 8, 40),
      graphite,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, -0.88 - i * 0.08, -0.08);
    character.add(ring);
  }
  const foot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.85, 0.16, 64),
    shell,
  );
  foot.position.set(0, -1.31, -0.06);
  foot.castShadow = true;
  foot.receiveShadow = true;
  character.add(foot);
  const sole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.82, 0.055, 64),
    graphite,
  );
  sole.position.set(0, -1.41, -0.06);
  character.add(sole);
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.2, -0.1, -0.45),
    new THREE.Vector3(1.64, -0.44, -0.45),
    new THREE.Vector3(1.62, -1.06, -0.35),
    new THREE.Vector3(1.02, -1.26, -0.12),
    new THREE.Vector3(0.52, -1.22, -0.12),
  ]);
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(cableCurve, 42, 0.025, 8, false),
    graphite,
  );
  cable.castShadow = true;
  character.add(cable);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.ShadowMaterial({ opacity: 0.11 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.45;
  ground.receiveShadow = true;
  scene.add(ground);

  let frame = 0,
    visible = false,
    contextLost = false,
    bits = 4;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduceMotion.matches;
  const pointer = new THREE.Vector2();
  const smoothedPointer = new THREE.Vector2();
  const pause = document.createElement("button");
  pause.className = "motion-toggle";
  host.append(pause);
  function updatePauseButton() {
    pause.textContent = paused ? "▷" : "Ⅱ";
    pause.setAttribute(
      "aria-label",
      paused ? "Play companion animation" : "Pause companion animation",
    );
    pause.setAttribute("aria-pressed", String(paused));
  }
  function render(time = 0) {
    frame = 0;
    if (!visible || contextLost || document.hidden) return;
    const t = paused ? 0 : time * 0.001;
    smoothedPointer.lerp(pointer, paused ? 1 : 0.075);
    head.rotation.y = -0.11 + smoothedPointer.x * 0.19;
    head.rotation.x = -0.035 + smoothedPointer.y * 0.1;
    head.rotation.z = -0.065 + (paused ? 0 : Math.sin(t * 0.8) * 0.026);
    head.position.y = 0.25 + (paused ? 0 : Math.sin(t * 1.2) * 0.036);
    const phase = t % 5.4;
    uniforms.uBlink.value =
      phase > 5.13 ? Math.max(0.06, Math.abs((phase - 5.265) / 0.135)) : 1;
    uniforms.uTime.value = t;
    uniforms.uBits.value = bits;
    uniforms.uLook.value.set(smoothedPointer.x, -smoothedPointer.y);
    renderer.render(scene, camera);
    host.dataset.ready = "true";
    if (!paused) frame = requestAnimationFrame(render);
  }
  function schedule() {
    if (!frame && visible && !contextLost && !document.hidden)
      frame = requestAnimationFrame(render);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function resize() {
    const { width, height } = stage.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.position.set(2.4, 1.4, 5.9);
    if (camera.aspect < 1.1) camera.position.multiplyScalar(1.13);
    camera.lookAt(0, -0.13, 0);
    camera.updateProjectionMatrix();
    schedule();
  }
  pause.addEventListener("click", () => {
    paused = !paused;
    updatePauseButton();
    stop();
    schedule();
  });
  reduceMotion.addEventListener("change", () => {
    paused = reduceMotion.matches;
    updatePauseButton();
    stop();
    schedule();
  });
  updatePauseButton();
  stage.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || reduceMotion.matches) return;
    const rect = stage.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      ((event.clientY - rect.top) / rect.height) * 2 - 1,
    );
    schedule();
  });
  stage.addEventListener("pointerleave", () => {
    pointer.set(0, 0);
    schedule();
  });
  window.addEventListener("precisionchange", (event) => {
    bits = event.detail.bits;
    schedule();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else schedule();
  });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      if (visible) {
        resize();
        schedule();
      } else stop();
    },
    { threshold: 0.01 },
  ).observe(stage);
  renderer.domElement.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    contextLost = true;
    stop();
    host.dataset.ready = "false";
    renderer.domElement.style.visibility = "hidden";
    pause.hidden = true;
  });
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    contextLost = false;
    renderer.domElement.style.visibility = "";
    pause.hidden = false;
    schedule();
  });
  window.addEventListener("pagehide", stop);
  resize();
})();
