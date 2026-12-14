from collections.abc import AsyncGenerator

from fastapi import Request
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker


async def get_db_session(request: Request) -> AsyncGenerator[AsyncSession, None]:
    """Yield the request-scoped database session.

    The session commits when the request succeeds and rolls back when it raises,
    so handlers own their statements but not the transaction boundary. No
    connection opens until a statement runs, so handlers that do not touch the
    database work while it is unavailable.
    """
    session_factory: async_sessionmaker[AsyncSession] = request.app.state.session_factory
    async with session_factory() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        await session.commit()
