from fastapi import WebSocket
from typing import Dict, Optional
from models import UserSession, PreferredGender

class MatchmakingManager:
    def __init__(self):
        self.waiting_sockets: Dict[str, WebSocket] = {}
        self.waiting_users: Dict[str, UserSession] = {}

    async def add_user(self, user: UserSession, websocket: WebSocket) -> Optional[UserSession]:
        self.waiting_users[user.session_id] = user
        self.waiting_sockets[user.session_id] = websocket
        
        # Check for match
        match = self.find_match(user)
        return match

    def remove_user(self, session_id: str):
        if session_id in self.waiting_users:
            del self.waiting_users[session_id]
        if session_id in self.waiting_sockets:
            del self.waiting_sockets[session_id]

    def find_match(self, user: UserSession) -> Optional[UserSession]:
        for pid, p_user in list(self.waiting_users.items()):
            if pid == user.session_id:
                continue
            if self._is_compatible(user, p_user):
                return p_user
        return None

    def _is_compatible(self, u1: UserSession, u2: UserSession) -> bool:
        # u2 wants u1's gender?
        if u2.preferred_gender != PreferredGender.ANY and u2.preferred_gender.value != u1.gender.value:
            return False
        # u1 wants u2's gender?
        if u1.preferred_gender != PreferredGender.ANY and u1.preferred_gender.value != u2.gender.value:
            return False
        return True

matchmaker = MatchmakingManager()
