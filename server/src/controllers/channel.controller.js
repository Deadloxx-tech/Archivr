import Channel from '../models/Channel.js';
import Message from '../models/Message.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';

// GET /api/v1/channels
export const getChannels = catchAsync(async (req, res) => {
  const { workspaceId } = req.query;
  const filter = { workspaceId };
  // Show public channels and channels user is member of
  filter.$or = [{ type: 'public' }, { memberIds: req.userId }];

  const channels = await Channel.find(filter)
    .populate('memberIds', 'name email avatar')
    .sort({ lastMessageAt: -1, createdAt: -1 });

  // Optimize: Batch fetch the latest message for all retrieved channels in a single aggregation
  // query, avoiding the N+1 query pattern.
  const channelIds = channels.map((c) => c._id);

  // Retrieve the latest message for each channel by matching, sorting by creation time descending,
  // and selecting the first message per channelId.
  const latestMessages = await Message.aggregate([
    { $match: { channelId: { $in: channelIds } } },
    { $sort: { createdAt: -1 } },
    { $group: { _id: '$channelId', lastMessage: { $first: '$$ROOT' } } },
  ]);

  // Populate sender details for the aggregated message fields (using the 'User' model as
  // 'lastMessage.senderId' is a nested plain-object path).
  await Message.populate(latestMessages, {
    path: 'lastMessage.senderId',
    select: 'name avatar',
    model: 'User',
  });

  // Create an O(1) Map lookup from channelId to its latest message
  const lastMessageMap = new Map();
  latestMessages.forEach((item) => {
    if (item._id && item.lastMessage) {
      lastMessageMap.set(item._id.toString(), item.lastMessage);
    }
  });

  const channelsWithMeta = channels.map((channel) => {
    const lastMessage = lastMessageMap.get(channel._id.toString()) || null;
    return { ...channel.toObject(), lastMessage };
  });

  res.json({ success: true, data: { channels: channelsWithMeta } });
});

// POST /api/v1/channels
export const createChannel = catchAsync(async (req, res) => {
  const { workspaceId, name, type, memberIds } = req.body;
  const channel = await Channel.create({
    workspaceId,
    name,
    type,
    memberIds: [...new Set([req.userId.toString(), ...(memberIds || [])])],
    createdBy: req.userId,
  });

  // Create system message
  await Message.create({
    channelId: channel._id,
    senderId: req.userId,
    content: `Channel #${name} was created`,
    type: 'system',
  });

  const populated = await Channel.findById(channel._id).populate('memberIds', 'name email avatar');
  res.status(201).json({ success: true, data: { channel: populated } });
});

// GET /api/v1/channels/:id/messages
export const getMessages = catchAsync(async (req, res) => {
  const { page, limit } = req.query;
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = Math.min(parseInt(limit, 10) || 50, 100);
  const skip = (pageNum - 1) * limitNum;

  const [messages, total] = await Promise.all([
    Message.find({ channelId: req.params.id })
      .populate('senderId', 'name email avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Message.countDocuments({ channelId: req.params.id }),
  ]);

  res.json({
    success: true,
    data: { messages: messages.reverse() },
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
  });
});

// POST /api/v1/channels/:id/messages
export const sendMessage = catchAsync(async (req, res) => {
  const message = await Message.create({
    channelId: req.params.id,
    senderId: req.userId,
    content: req.body.content,
  });

  // Update channel lastMessageAt
  await Channel.findByIdAndUpdate(req.params.id, { lastMessageAt: new Date() });

  const populated = await Message.findById(message._id).populate('senderId', 'name email avatar');
  res.status(201).json({ success: true, data: { message: populated } });
});

// DELETE /api/v1/channels/:id/messages/:msgId
export const deleteMessage = catchAsync(async (req, res) => {
  const message = await Message.findById(req.params.msgId);
  if (!message) throw ApiError.notFound('Message not found');
  if (message.senderId.toString() !== req.userId.toString()) {
    throw ApiError.forbidden('You can only delete your own messages');
  }
  await message.deleteOne();
  res.json({ success: true, data: { message: 'Message deleted' } });
});
