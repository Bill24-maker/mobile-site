export type RendererKind = 'webgpu' | 'webgl';

export interface RendererHandle {
  renderer: any;
  kind: RendererKind;
  note: string;
  setPixelRatio(n: number): void;
  setSize(w: number, h: number): void;
  render(scene: any, camera: any): void;
  dispose(): void;
}

async function requestAdapterWithTimeout(): Promise<any> {
  const gpu = (navigator as any).gpu;
  if (!gpu || typeof gpu.requestAdapter !== 'function') {
    return null;
  }
  return Promise.race([
    gpu.requestAdapter(),
    new Promise((resolve) => setTimeout(() => resolve(null), 2500)),
  ]);
}

async function requestDeviceWithTimeout(adapter: any): Promise<any> {
  if (!adapter || typeof adapter.requestDevice !== 'function') {
    return null;
  }
  return Promise.race([
    adapter.requestDevice(),
    new Promise((resolve) => setTimeout(() => resolve(null), 2500)),
  ]);
}

export async function createRenderer(
  container: HTMLElement,
): Promise<RendererHandle> {
  if (!container) {
    throw new Error('Renderer container is required');
  }

  const THREE: any = await import('three');
  let renderer: any = null;
  let kind: RendererKind = 'webgl';
  let note = 'WebGL 2 渲染器';

  try {
    const adapter = await requestAdapterWithTimeout();
    const device = await requestDeviceWithTimeout(adapter);

    if (adapter && device) {
      // @ts-ignore - three/webgpu types may be split from the main package.
      const webgpuModule: any = await import('three/webgpu');
      const WebGPURenderer = webgpuModule.WebGPURenderer;

      if (WebGPURenderer) {
        const candidate = new WebGPURenderer({ antialias: true });
        if (typeof candidate.init === 'function') {
          await candidate.init?.();
        }
        renderer = candidate;
        kind = 'webgpu';
        note = 'WebGPU 渲染器';
      }
    }
  } catch {
    renderer = null;
    note = '切回 WebGL 2 渲染器';
  }

  if (!renderer) {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    kind = 'webgl';
    note = 'WebGL 2 渲染器';
  }

  container.appendChild(renderer.domElement);

  if ('outputColorSpace' in renderer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  if ('shadowMap' in renderer) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  const handle: RendererHandle = {
    renderer,
    kind,
    note,
    setPixelRatio(n: number): void {
      renderer.setPixelRatio(Math.max(0.5, n));
    },
    setSize(width: number, height: number): void {
      renderer.setSize(width, height);
    },
    render(scene: any, camera: any): void {
      renderer.render(scene, camera);
    },
    dispose(): void {
      renderer.dispose?.();
      const dom = renderer.domElement;
      if (dom?.parentElement) {
        dom.parentElement.removeChild(dom);
      }
    },
  };

  return handle;
}
