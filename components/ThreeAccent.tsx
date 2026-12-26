"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export function ThreeAccent() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = host.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, 7.5);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(node.clientWidth, node.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    node.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffe6c6, 1.5));
    const keyLight = new THREE.PointLight(0xffd39b, 32, 12);
    keyLight.position.set(2.4, 2.4, 3.8);
    scene.add(keyLight);
    const fillLight = new THREE.PointLight(0xe4b3b0, 15, 11);
    fillLight.position.set(-2.6, -1.5, 2.8);
    scene.add(fillLight);

    const sculpture = new THREE.Group();
    scene.add(sculpture);

    const pearl = new THREE.Mesh(
      new THREE.SphereGeometry(0.94, 48, 48),
      new THREE.MeshPhysicalMaterial({
        color: 0xf0cfa0,
        metalness: 0.34,
        roughness: 0.2,
        clearcoat: 1,
        clearcoatRoughness: 0.16,
        transparent: true,
        opacity: 0.74,
      })
    );
    sculpture.add(pearl);

    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.11, 2),
      new THREE.MeshBasicMaterial({
        color: 0xf4d9ac,
        wireframe: true,
        transparent: true,
        opacity: 0.24,
      })
    );
    sculpture.add(shell);

    const orbitGroup = new THREE.Group();
    sculpture.add(orbitGroup);
    const orbitMaterial = new THREE.MeshBasicMaterial({
      color: 0xe9c58f,
      transparent: true,
      opacity: 0.78,
    });
    const orbits = [
      { radius: 1.48, tube: 0.008, x: 1.04, y: 0.18, z: 0.22 },
      { radius: 1.68, tube: 0.005, x: 0.22, y: 1.23, z: -0.37 },
      { radius: 1.34, tube: 0.004, x: 1.42, y: -0.36, z: 0.86 },
    ];
    for (const orbit of orbits) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(orbit.radius, orbit.tube, 8, 200),
        orbitMaterial.clone()
      );
      ring.rotation.set(orbit.x, orbit.y, orbit.z);
      orbitGroup.add(ring);
    }

    const beadGeometry = new THREE.SphereGeometry(0.06, 16, 16);
    const beadMaterial = new THREE.MeshBasicMaterial({ color: 0xffe7be });
    const beads: THREE.Mesh[] = [];
    for (let index = 0; index < 3; index++) {
      const bead = new THREE.Mesh(beadGeometry, beadMaterial);
      const angle = (index / 3) * Math.PI * 2;
      bead.position.set(Math.cos(angle) * 1.49, Math.sin(angle) * 1.49, 0);
      bead.userData.angle = angle;
      orbitGroup.add(bead);
      beads.push(bead);
    }

    const particleCount = window.innerWidth < 760 ? 210 : 480;
    const positions = new Float32Array(particleCount * 3);
    for (let index = 0; index < particleCount; index++) {
      const radius = 1.8 + Math.random() * 2.7;
      const angle = Math.random() * Math.PI * 2;
      positions[index * 3] = Math.cos(angle) * radius;
      positions[index * 3 + 1] = Math.sin(angle) * radius;
      positions[index * 3 + 2] = (Math.random() - 0.5) * 2.8;
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const dustMaterial = new THREE.PointsMaterial({
      color: 0xffe4b7,
      size: 0.032,
      transparent: true,
      opacity: 0.86,
      sizeAttenuation: true,
    });
    const dust = new THREE.Points(dustGeometry, dustMaterial);
    sculpture.add(dust);
    sculpture.position.set(0.45, 0.03, 0);

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (event: PointerEvent) => {
      const bounds = node.getBoundingClientRect();
      pointer.x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.32;
      pointer.y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.24;
    };
    node.addEventListener("pointermove", onPointerMove);

    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const time = performance.now() * 0.00024;
      sculpture.rotation.y += 0.0015;
      sculpture.rotation.x += (pointer.y - sculpture.rotation.x) * 0.018;
      sculpture.rotation.z += (pointer.x - sculpture.rotation.z) * 0.018;
      sculpture.position.y = Math.sin(time) * 0.12;
      shell.rotation.y -= 0.0014;
      shell.rotation.x += 0.0007;
      orbitGroup.rotation.y = Math.sin(time * 0.8) * 0.16;
      orbitGroup.rotation.z += 0.002;
      beads.forEach((bead, index) => {
        const angle = time * (index % 2 ? -0.9 : 0.9) + bead.userData.angle;
        bead.position.set(Math.cos(angle) * 1.49, Math.sin(angle) * 1.49, Math.sin(angle * 2) * 0.2);
      });
      dust.rotation.y -= 0.00035;
      renderer.render(scene, camera);
    };
    draw();

    const resize = () => {
      if (!node.isConnected) return;
      camera.aspect = node.clientWidth / Math.max(node.clientHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(node.clientWidth, node.clientHeight);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(node);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      node.removeEventListener("pointermove", onPointerMove);
      pearl.geometry.dispose();
      pearl.material.dispose();
      shell.geometry.dispose();
      shell.material.dispose();
      orbitGroup.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
          else object.material.dispose();
        }
      });
      beadGeometry.dispose();
      beadMaterial.dispose();
      dustGeometry.dispose();
      dustMaterial.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div aria-hidden="true" className="three-accent" ref={host} />;
}
