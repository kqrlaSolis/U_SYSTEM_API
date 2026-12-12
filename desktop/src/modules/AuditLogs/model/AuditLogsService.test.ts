import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpClient } from '../../../shared/http/HttpClient';
import { AuditLogsService } from './AuditLogsService';

describe('AuditLogsService', () => {
  beforeEach(() => {
    vi.spyOn(HttpClient, 'Get').mockResolvedValue({ Items: [], TotalCount: 0, Page: 1, PageSize: 20 });
  });

  it('incluye completo el día elegido en Hasta', async () => {
    await AuditLogsService.GetPaged(1, 20, {
      Module: '',
      Action: '',
      From: '2026-12-11',
      To: '2026-12-11',
    });

    expect(HttpClient.Get).toHaveBeenCalledWith(
      '/api/v1/audit-logs',
      expect.objectContaining({ From: '2026-12-11', To: '2026-12-11T23:59:59' }),
    );
  });

  it('no manda rango cuando las fechas están vacías', async () => {
    await AuditLogsService.GetPaged(1, 20, { Module: '', Action: '', From: '', To: '' });

    expect(HttpClient.Get).toHaveBeenCalledWith(
      '/api/v1/audit-logs',
      expect.objectContaining({ From: '', To: '' }),
    );
  });
});
