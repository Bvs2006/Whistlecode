from __future__ import annotations
from typing import Dict, Any, Optional, Tuple, List
from ..models.workflow import Step, TargetCandidate, Postcondition, ActionType
from ..models.run import VerificationState
from .base import BaseDriver, DriverHealth


class FileDriver(BaseDriver):
    """
    File system automation driver stub for file surfaces.
    """

    def __init__(self):
        super().__init__(surface="file")

    async def health(self) -> DriverHealth:
        return DriverHealth(
            status="available",
            surface="file",
            details={"sandbox_root": "sandbox"}
        )

    async def find_target(
        self,
        step: Step,
        candidates: Optional[List[TargetCandidate]] = None
    ) -> Tuple[Optional[Any], Optional[str], Optional[TargetCandidate]]:
        return None, None, None

    async def act(
        self,
        step: Step,
        parameters: Dict[str, Any]
    ) -> Tuple[bool, Optional[str], Dict[str, Any]]:
        if step.action == ActionType.TOOL_CALL:
            tool_id = step.args.get("tool") or step.name
            from app.tools.registry import execute_tool, get_tool
            tool_spec = get_tool(tool_id)
            if not tool_spec:
                return False, f"Unregistered tool '{tool_id}'. Only tools in the Capability Registry can be executed.", {"surface": "file"}
            resolved_step_args = {}
            for k, v in step.args.items():
                if k == "tool":
                    continue
                if isinstance(v, str):
                    val_str = v
                    for pk, pv in parameters.items():
                        val_str = val_str.replace(f"{{{{{pk}}}}}", str(pv))
                    resolved_step_args[k] = val_str
                else:
                    resolved_step_args[k] = v
            merged_args = {**resolved_step_args, **parameters}
            perms = tool_spec.required_permissions or []
            res = await execute_tool(tool_id, merged_args, granted_permissions=perms)
            if res.get("status") == "success":
                return True, None, {"status": "success", "result": res.get("result"), "surface": "file"}
            return False, res.get("message", "Tool execution failed"), {"error": res, "surface": "file"}
        return True, None, {"surface": "file"}

    async def observe(self, query: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return {"surface": "file"}

    async def verify(
        self,
        conditions: List[Postcondition],
        parameters: Dict[str, Any]
    ) -> Tuple[VerificationState, Dict[str, Any]]:
        return VerificationState.VERIFIED_SUCCESS, {"surface": "file"}

    async def capture_state(self) -> Dict[str, Any]:
        return {"surface": "file"}
