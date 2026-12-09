//! 跨平台游戏核心：托管调度时钟与离线模拟策略。
//!
//! 时钟、开关及周期均由调用方提供；本模块不访问平台时间、存档或界面。

#[repr(i32)]
#[derive(Debug, PartialEq, Eq)]
pub enum OfflineSimulationMode {
    NextTick = 0,
    Fast = 1,
    Full = 2,
}

pub fn offline_simulation_mode(remaining_ms: f64) -> OfflineSimulationMode {
    if !remaining_ms.is_finite() || remaining_ms <= 10_000.0 {
        OfflineSimulationMode::NextTick
    } else if remaining_ms < 50_000.0 {
        OfflineSimulationMode::Fast
    } else {
        OfflineSimulationMode::Full
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn oreki_offline_simulation_mode(remaining_ms: f64) -> i32 {
    offline_simulation_mode(remaining_ms) as i32
}

#[derive(Default)]
pub struct HostingClock {
    sequence: f64,
    anchor_ms: f64,
    advanced: bool,
}

impl HostingClock {
    pub fn advance(&mut self, enabled: bool, now_ms: f64, interval_seconds: f64) -> f64 {
        self.advanced = false;
        if !enabled {
            return self.sequence;
        }
        if self.sequence == 0.0 {
            self.anchor_ms = now_ms;
            self.sequence = 1.0;
            self.advanced = true;
        } else if now_ms - self.anchor_ms >= interval_seconds * 1000.0 {
            // 恢复或长时间空档后只前进一拍，不累计补跑。
            self.anchor_ms = now_ms;
            self.sequence += 1.0;
            self.advanced = true;
        }
        self.sequence
    }
}

// WASM 接口只传递值和独立实例句柄，不读取浏览器或原生平台状态。
#[unsafe(no_mangle)]
pub extern "C" fn oreki_hosting_clock_new() -> *mut HostingClock {
    Box::into_raw(Box::new(HostingClock::default()))
}

/// # Safety
/// 句柄必须由 `oreki_hosting_clock_new` 创建，且只能释放一次。
#[unsafe(no_mangle)]
pub unsafe extern "C" fn oreki_hosting_clock_free(clock: *mut HostingClock) {
    if !clock.is_null() {
        unsafe { drop(Box::from_raw(clock)) };
    }
}

/// # Safety
/// 非空句柄必须指向尚未释放且没有并发访问的 `HostingClock`。
#[unsafe(no_mangle)]
pub unsafe extern "C" fn oreki_hosting_clock_advance(
    clock: *mut HostingClock,
    enabled: i32,
    now_ms: f64,
    interval_seconds: f64,
) -> f64 {
    match unsafe { clock.as_mut() } {
        Some(clock) => clock.advance(enabled != 0, now_ms, interval_seconds),
        None => f64::NAN,
    }
}

/// # Safety
/// 非空句柄必须指向尚未释放的 `HostingClock`。
#[unsafe(no_mangle)]
pub unsafe extern "C" fn oreki_hosting_clock_advanced(clock: *const HostingClock) -> i32 {
    match unsafe { clock.as_ref() } {
        Some(clock) => i32::from(clock.advanced),
        None => 0,
    }
}

/// # Safety
/// 非空句柄必须指向尚未释放的 `HostingClock`。
#[unsafe(no_mangle)]
pub unsafe extern "C" fn oreki_hosting_clock_anchor(clock: *const HostingClock) -> f64 {
    match unsafe { clock.as_ref() } {
        Some(clock) => clock.anchor_ms,
        None => f64::NAN,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn offline_simulation_preserves_thresholds_with_fractional_milliseconds() {
        assert_eq!(
            offline_simulation_mode(f64::NAN),
            OfflineSimulationMode::NextTick
        );
        assert_eq!(
            offline_simulation_mode(f64::INFINITY),
            OfflineSimulationMode::NextTick
        );
        assert_eq!(
            offline_simulation_mode(-1.0),
            OfflineSimulationMode::NextTick
        );
        assert_eq!(
            offline_simulation_mode(10_000.0),
            OfflineSimulationMode::NextTick
        );
        assert_eq!(
            offline_simulation_mode(10_000.25),
            OfflineSimulationMode::Fast
        );
        assert_eq!(
            offline_simulation_mode(49_999.75),
            OfflineSimulationMode::Fast
        );
        assert_eq!(
            offline_simulation_mode(50_000.0),
            OfflineSimulationMode::Full
        );
    }

    #[test]
    fn native_instances_keep_independent_state_and_do_not_catch_up() {
        let mut first = HostingClock::default();
        let mut second = HostingClock::default();
        assert_eq!(first.advance(true, 0.0, 10.0), 1.0);
        assert!(first.advanced);
        assert_eq!(first.advance(true, 9_999.0, 10.0), 1.0);
        assert!(!first.advanced);
        assert_eq!(second.advance(true, 500.0, 1.0), 1.0);
        assert_eq!(first.advance(true, 100_000.0, 10.0), 2.0);
        assert_eq!(first.anchor_ms, 100_000.0);
        assert_eq!(second.anchor_ms, 500.0);
        assert_eq!(first.advance(false, 200_000.0, 10.0), 2.0);
        assert!(!first.advanced);
        assert_eq!(first.advance(true, 200_000.0, 10.0), 3.0);
    }

    #[test]
    fn native_abi_rejects_null_and_manages_independent_handles() {
        let first = oreki_hosting_clock_new();
        let second = oreki_hosting_clock_new();
        unsafe {
            assert!(oreki_hosting_clock_advance(std::ptr::null_mut(), 1, 0.0, 1.0).is_nan());
            assert!(oreki_hosting_clock_anchor(std::ptr::null()).is_nan());
            assert_eq!(oreki_hosting_clock_advanced(std::ptr::null()), 0);
            assert_eq!(oreki_hosting_clock_advance(first, 1, 0.0, 1.0), 1.0);
            assert_eq!(oreki_hosting_clock_advance(first, 1, 1_000.0, 1.0), 2.0);
            assert_eq!(oreki_hosting_clock_advance(second, 1, 500.0, 10.0), 1.0);
            assert_eq!(oreki_hosting_clock_anchor(first), 1_000.0);
            assert_eq!(oreki_hosting_clock_anchor(second), 500.0);
            oreki_hosting_clock_free(first);
            oreki_hosting_clock_free(second);
            oreki_hosting_clock_free(std::ptr::null_mut());
        }
    }
}
