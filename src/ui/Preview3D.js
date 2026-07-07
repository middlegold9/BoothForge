import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import * as THREE from "three";
/** Interactive three.js preview of the selected concept. */
export function Preview3D({ sceneSpec }) {
    const mountRef = useRef(null);
    useEffect(() => {
        const mount = mountRef.current;
        const width = mount.clientWidth || 400;
        const height = 320;
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0b1120);
        const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
        camera.position.set(sceneSpec.booth.width * 1.4, sceneSpec.booth.depth * 1.6, sceneSpec.booth.width * 1.6);
        camera.lookAt(0, 0, 0);
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(width, height);
        mount.innerHTML = "";
        mount.appendChild(renderer.domElement);
        scene.add(new THREE.AmbientLight(0xffffff, 0.7));
        const dir = new THREE.DirectionalLight(0xffffff, 0.8);
        dir.position.set(5, 10, 7);
        scene.add(dir);
        // Floor
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(sceneSpec.booth.width, sceneSpec.booth.depth), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        floor.rotation.x = -Math.PI / 2;
        scene.add(floor);
        for (const m of sceneSpec.meshes) {
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(m.size[0], m.size[1], m.size[2]), new THREE.MeshStandardMaterial({ color: new THREE.Color(m.color) }));
            mesh.position.set(m.position[0], m.position[1], m.position[2]);
            scene.add(mesh);
        }
        let frame = 0;
        const animate = () => {
            frame = requestAnimationFrame(animate);
            camera.position.x = Math.cos(frame / 120) * sceneSpec.booth.width * 1.8;
            camera.position.z = Math.sin(frame / 120) * sceneSpec.booth.width * 1.8;
            camera.lookAt(0, 0, 0);
            renderer.render(scene, camera);
        };
        animate();
        return () => {
            cancelAnimationFrame(frame);
            renderer.dispose();
            mount.innerHTML = "";
        };
    }, [sceneSpec]);
    return _jsx("div", { ref: mountRef, style: { width: "100%", height: 320, borderRadius: 8, overflow: "hidden" } });
}
