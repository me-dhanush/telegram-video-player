import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request) {
  try {
    const body = await request.json();

    const { telegramChatId, messageId, time, text } = body;
    const normalizedChatId = String(telegramChatId ?? "");
    const normalizedMessageId = Number(messageId);
    const normalizedTime = Number(time);

    if (
      !normalizedChatId ||
      !Number.isSafeInteger(normalizedMessageId) ||
      normalizedMessageId <= 0 ||
      !Number.isFinite(normalizedTime) ||
      normalizedTime < 0 ||
      typeof text !== "string" ||
      !text.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
        },
        { status: 400 },
      );
    }

    // Videos are streamed directly from Telegram and may never have been
    // included in the background database sync. Create the lightweight
    // relation row on demand so notes can still reference that Telegram video.
    const video = await prisma.video.upsert({
      where: {
        telegramChatId_messageId: {
          telegramChatId: normalizedChatId,
          messageId: normalizedMessageId,
        },
      },
      create: {
        telegramChatId: normalizedChatId,
        messageId: normalizedMessageId,
      },
      update: {},
    });

    if (!video) {
      return NextResponse.json(
        {
          success: false,
          error: "Video not found in database",
        },
        { status: 404 },
      );
    }

    const note = await prisma.note.create({
      data: {
        time: normalizedTime,
        text: text.trim(),
        videoId: video.id,
      },
    });

    console.info("[Notes] Note created", { noteId: note.id });

    return NextResponse.json({
      success: true,
      note,
    });
  } catch (error) {
    console.error("[Notes] Could not create note", error);

    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 },
    );
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const telegramChatId = searchParams.get("telegramChatId");
    const messageId = searchParams.get("messageId");

    if (!telegramChatId || !messageId) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
        },
        { status: 400 },
      );
    }

    const video = await prisma.video.upsert({
      where: {
        telegramChatId_messageId: {
          telegramChatId: String(telegramChatId),
          messageId: Number(messageId),
        },
      },
      create: {
        telegramChatId: String(telegramChatId),
        messageId: Number(messageId),
      },
      update: {},
      include: {
        notes: {
          orderBy: {
            time: "asc",
          },
        },
      },
    });

    if (!video) {
      return NextResponse.json(
        {
          success: false,
          error: "Video not found in database",
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      notes: video.notes,
    });
  } catch (error) {
    console.error("[Notes] Could not fetch notes", error);

    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 },
    );
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing note id",
        },
        { status: 400 },
      );
    }

    await prisma.note.delete({
      where: {
        id,
      },
    });

    console.info("[Notes] Note deleted", { noteId: id });

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("[Notes] Could not delete note", error);

    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 },
    );
  }
}

export async function PUT(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing note id",
        },
        { status: 400 },
      );
    }

    const body = await request.json();
    const { time, text } = body;

    if (time === undefined || !text) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
        },
        { status: 400 },
      );
    }

    const note = await prisma.note.update({
      where: {
        id,
      },
      data: {
        time: Number(time),
        text,
      },
    });

    console.info("[Notes] Note updated", { noteId: note.id });

    return NextResponse.json({
      success: true,
      note,
    });
  } catch (error) {
    console.error("[Notes] Could not update note", error);

    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 },
    );
  }
}
