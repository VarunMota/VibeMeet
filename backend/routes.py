from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException
from typing import Dict
from models import SessionStart, UserSession, Room, ReportRequest
from matchmaking import matchmaker
from signaling import manager
import uuid
import time

router = APIRouter()

# In-memory storage
sessions: Dict[str, UserSession] = {}
rooms: Dict[str, Room] = {}

@router.post("/api/session/start")
async def start_session(data: SessionStart):
    session_id = str(uuid.uuid4())
    user = UserSession(session_id, data.gender, data.preferred_gender)
    sessions[session_id] = user
    return {"session_id": session_id}

@router.get("/api/guidelines")
async def get_guidelines():
    return {"guidelines": "No nudity, harassment, or illegal content. Violations may lead to permanent ban."}

@router.post("/api/report")
async def report_user(report: ReportRequest):
    # In a real app, save to DB
    # For now, just log or increment count if we had user objects
    if report.reported_session_id in sessions:
        sessions[report.reported_session_id].reports_count += 1
        if sessions[report.reported_session_id].reports_count >= 3:
            sessions[report.reported_session_id].is_banned = True
    return {"status": "reported"}

@router.websocket("/ws/matchmaking/{session_id}")
async def matchmaking_endpoint(websocket: WebSocket, session_id: str):
    await websocket.accept()
    
    if session_id not in sessions:
        await websocket.close(code=4001)
        return

    user = sessions[session_id]
    if user.is_banned:
        await websocket.close(code=4003, reason="Banned")
        return

    match = await matchmaker.add_user(user, websocket)
    
    if match:
        room_id = str(uuid.uuid4())
        room = Room(room_id, user.session_id, match.session_id)
        rooms[room_id] = room
        
        # Notify match
        match_socket = matchmaker.waiting_sockets.get(match.session_id)
        if match_socket:
            await match_socket.send_json({"type": "matched", "roomId": room_id, "partnerId": user.session_id})
            await websocket.send_json({"type": "matched", "roomId": room_id, "partnerId": match.session_id})
            
            matchmaker.remove_user(user.session_id)
            matchmaker.remove_user(match.session_id)
    
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        matchmaker.remove_user(session_id)

@router.websocket("/ws/signaling/{room_id}/{session_id}")
async def signaling_endpoint(websocket: WebSocket, room_id: str, session_id: str):
    await manager.connect(websocket, room_id)
    try:
        while True:
            data = await websocket.receive_json()
            # Forward to other user in room
            await manager.broadcast(data, room_id, websocket)
    except WebSocketDisconnect:
        manager.disconnect(websocket, room_id)
        # Notify other user?
        await manager.broadcast({"type": "partner_disconnected"}, room_id, websocket)
