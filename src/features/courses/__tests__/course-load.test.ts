import assert from 'node:assert/strict';
import test from 'node:test';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { api } from '@/lib/axios';
import { getCourseDetail } from '../services/course.service';

test('a course that cannot be loaded fails instead of showing a stand-in', async () => {
  const adapter = api.defaults.adapter;
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    throw new AxiosError('refused', 'ERR_BAD_REQUEST', config, null, {
      status: 404, statusText: '', headers: {}, config, data: { error: 'COURSE_NOT_FOUND', message: 'Không tìm thấy' },
    });
  };
  try {
    await assert.rejects(getCourseDetail('93dc6c93-4055-41d7-80a5-d9d40dbc2036'), { httpStatus: 404 });
  } finally {
    api.defaults.adapter = adapter;
  }
});
