package com.coffee_shop.backEnd.DTO;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class SessionRequest {

    @NotNull(message = "Thời lượng phiên học không được để trống!")
    @Min(value = 1, message = "Thời lượng phiên học phải lớn hơn hoặc bằng 1 phút!")
    Integer durationMinutes;
}
