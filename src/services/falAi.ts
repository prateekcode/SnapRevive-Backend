import axios, { AxiosResponse } from 'axios';
import { config } from '@/config';
import logger from '@/utils/logger';
import { FalAiResponse } from '@/types';

class FalAiService {
  private apiKey: string;
  private modelId: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = config.falAi.apiKey;
    this.modelId = config.falAi.modelId;
    this.baseUrl = 'https://fal.run/fal-ai';
  }

  /**
   * Submit a photo restoration job to fal.ai
   */
  async submitRestorationJob(imageUrl: string): Promise<{ jobId: string }> {
    try {
      const response: AxiosResponse = await axios.post(
        `${this.baseUrl}/${this.modelId}`,
        {
          image_url: imageUrl,
          // Additional parameters for photo restoration
          scale: 2, // Upscale factor
          face_enhance: true, // Enhance faces
          background_enhance: true, // Enhance background
          codeformer_fidelity: 0.7, // Balance between quality and fidelity
        },
        {
          headers: {
            'Authorization': `Key ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000, // 30 seconds timeout
        }
      );

      const jobId = response.data.request_id;
      
      if (!jobId) {
        throw new Error('No job ID returned from fal.ai');
      }

      logger.info(`Photo restoration job submitted: ${jobId}`);
      return { jobId };
    } catch (error) {
      logger.error('Error submitting restoration job:', error);
      
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error('Invalid fal.ai API key');
        } else if (error.response?.status === 429) {
          throw new Error('Rate limit exceeded for fal.ai API');
        } else if (error.response?.data?.detail) {
          throw new Error(`fal.ai API error: ${error.response.data.detail}`);
        }
      }
      
      throw new Error('Failed to submit restoration job');
    }
  }

  /**
   * Check the status of a restoration job
   */
  async checkJobStatus(jobId: string): Promise<FalAiResponse> {
    try {
      const response: AxiosResponse = await axios.get(
        `${this.baseUrl}/${this.modelId}/requests/${jobId}`,
        {
          headers: {
            'Authorization': `Key ${this.apiKey}`,
          },
          timeout: 10000, // 10 seconds timeout
        }
      );

      return response.data as FalAiResponse;
    } catch (error) {
      logger.error('Error checking job status:', error);
      
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 404) {
          throw new Error('Job not found');
        } else if (error.response?.status === 401) {
          throw new Error('Invalid fal.ai API key');
        }
      }
      
      throw new Error('Failed to check job status');
    }
  }

  /**
   * Wait for job completion with polling
   */
  async waitForCompletion(
    jobId: string, 
    maxWaitTime: number = 300000, // 5 minutes
    pollInterval: number = 5000 // 5 seconds
  ): Promise<FalAiResponse> {
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWaitTime) {
      try {
        const result = await this.checkJobStatus(jobId);
        
        if (result.status === 'completed') {
          logger.info(`Job completed successfully: ${jobId}`);
          return result;
        } else if (result.status === 'failed') {
          throw new Error('Photo restoration job failed');
        }
        
        // Wait before next poll
        await new Promise(resolve => setTimeout(resolve, pollInterval));
      } catch (error) {
        if (error instanceof Error && error.message === 'Job not found') {
          // Job might still be initializing, continue polling
          await new Promise(resolve => setTimeout(resolve, pollInterval));
          continue;
        }
        throw error;
      }
    }
    
    throw new Error('Job timeout - restoration took too long');
  }

  /**
   * Process restoration job end-to-end
   */
  async processRestoration(imageUrl: string): Promise<string> {
    try {
      // Submit job
      const { jobId } = await this.submitRestorationJob(imageUrl);
      
      // Wait for completion
      const result = await this.waitForCompletion(jobId);
      
      if (!result.image?.url) {
        throw new Error('No restored image URL in response');
      }
      
      return result.image.url;
    } catch (error) {
      logger.error('Error processing restoration:', error);
      throw error;
    }
  }

  /**
   * Download image from URL
   */
  async downloadImage(imageUrl: string): Promise<Buffer> {
    try {
      const response = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        timeout: 30000,
      });
      
      return Buffer.from(response.data);
    } catch (error) {
      logger.error('Error downloading image:', error);
      throw new Error('Failed to download restored image');
    }
  }
}

export default new FalAiService();