import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { AIChatService } from '../services/aiChatService';
import { ChatHistory } from '../models/ChatHistory';

export const chatWithAI = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const student = req.student!;
    const { prompt, historyId } = req.body;

    if (!prompt || typeof prompt !== 'string' || prompt.trim() === '') {
      res.status(400).json({ success: false, message: 'Please provide a valid question or prompt.' });
      return;
    }

    const result = await AIChatService.generateCareerGuidance(student, prompt.trim(), historyId);

    res.status(200).json({
      success: true,
      reply: result.reply,
      source: result.source,
      apiKeyConfigured: result.apiKeyConfigured,
      historyId: result.historyId,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'AI guidance service temporarily unavailable',
    });
  }
};

export const getChatHistories = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const student = req.student!;
    const histories = await ChatHistory.find({ studentId: student._id })
      .select('title createdAt updatedAt')
      .sort({ updatedAt: -1 });

    res.status(200).json({ success: true, histories });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve chat histories' });
  }
};

export const getChatHistoryById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const student = req.student!;
    const { id } = req.params;

    const history = await ChatHistory.findOne({ _id: id, studentId: student._id });
    if (!history) {
      res.status(404).json({ success: false, message: 'Chat history not found' });
      return;
    }

    res.status(200).json({ success: true, history });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve chat history' });
  }
};

export const deleteChatHistory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const student = req.student!;
    const { id } = req.params;

    await ChatHistory.findOneAndDelete({ _id: id, studentId: student._id });
    res.status(200).json({ success: true, message: 'Chat thread deleted' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to delete chat thread' });
  }
};

