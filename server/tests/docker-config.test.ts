import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT_DIR = path.resolve(process.cwd(), '..');

describe('Docker & Container Deployment Configuration', () => {
  it('provides .dockerignore excluding local secrets and build artifacts', () => {
    const content = fs.readFileSync(path.join(ROOT_DIR, '.dockerignore'), 'utf8');
    expect(content).toContain('node_modules');
    expect(content).toContain('.env');
    expect(content).toContain('.git');
  });

  it('defines multi-stage production API Dockerfile with non-root user and HEALTHCHECK', () => {
    const content = fs.readFileSync(path.join(ROOT_DIR, 'Dockerfile'), 'utf8');
    expect(content).toContain('FROM node:22-alpine AS builder');
    expect(content).toContain('FROM node:22-alpine AS runner');
    expect(content).toContain('USER node');
    expect(content).toContain('HEALTHCHECK');
    expect(content).toContain('/api/health');
  });

  it('defines multi-stage Nginx frontend Dockerfile and reverse proxy config', () => {
    const dockerfile = fs.readFileSync(
      path.join(ROOT_DIR, 'client/Dockerfile'),
      'utf8',
    );
    const nginxConf = fs.readFileSync(
      path.join(ROOT_DIR, 'client/nginx.conf'),
      'utf8',
    );
    expect(dockerfile).toContain('FROM node:22-alpine AS builder');
    expect(dockerfile).toContain('FROM nginx:1.27-alpine AS runner');
    expect(dockerfile).toContain('HEALTHCHECK');
    expect(nginxConf).toContain('location /api/');
    expect(nginxConf).toContain('proxy_pass http://api:4000/api/');
  });

  it('orchestrates db, api, and web services cleanly in docker-compose.yml', () => {
    const compose = fs.readFileSync(path.join(ROOT_DIR, 'docker-compose.yml'), 'utf8');
    expect(compose).toContain('postgres:16-alpine');
    expect(compose).toContain('AUTO_MIGRATE: "true"');
    expect(compose).toContain('AUTO_SEED: "true"');
    expect(compose).toContain('service_healthy');
    expect(compose).toContain('prompthub_pgdata:');
  });
});
