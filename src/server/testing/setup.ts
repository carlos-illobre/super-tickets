// Antes de cada archivo de pruebas del servidor: las bases en memoria arrancan desde la plantilla
// que dejó packages/storage (ADR-006).
import { useTemplate } from '@carlos-illobre/storage/testing';

useTemplate();
